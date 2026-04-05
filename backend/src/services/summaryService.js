const prisma = require('../db/prisma');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma4:latest';

// In-progress set to prevent double-summarization of the same chunk
const inProgress = new Set();

async function callOllama(prompt) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5 * 60 * 1000); // 5 min timeout

  try {
    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: OLLAMA_MODEL, prompt, stream: false }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.response.trim();
  } finally {
    clearTimeout(timeout);
  }
}

// Summarize a single chunk, using the previous chunk's summary as rolling context
async function summarizeChunk(chunkId) {
  if (inProgress.has(chunkId)) return; // already running
  inProgress.add(chunkId);

  try {
    const chunk = await prisma.chunk.findUnique({
      where: { id: chunkId },
      include: { document: { select: { id: true } } },
    });
    if (!chunk || chunk.isSummarized || !chunk.document) return;

    // Fetch previous chunk's summary for rolling context
    let contextSection = '';
    if (chunk.orderIndex > 0) {
      const prevChunk = await prisma.chunk.findFirst({
        where: { documentId: chunk.documentId, orderIndex: chunk.orderIndex - 1 },
        select: { summary: true, isSummarized: true },
      });
      if (prevChunk?.isSummarized && prevChunk.summary) {
        contextSection = `Context from the previous section (for continuity, do not re-summarize):
${prevChunk.summary}

---
`;
      }
    }

    const prompt = `You are summarizing a section of a document for a reader who wants to retain ~50% of the detail.
${contextSection}Now summarize the following section. Write a dense, flowing summary that:
- Retains key arguments, facts, examples, and conclusions
- Preserves about half the original content's depth (not shallow bullets)
- Uses 4-6 concise bullet points, each 1-3 sentences
- References prior context naturally if relevant (e.g. "Building on the previous point...")
- Each bullet starts with "• "

Section to summarize:
${chunk.chunkText}

Summary:`;

    const summary = await callOllama(prompt);

    await prisma.chunk.updateMany({
      where: { id: chunkId },
      data: { summary, isSummarized: true, summaryFailed: false },
    });

    console.log(`[summarize] Chunk ${chunk.orderIndex} (doc ${chunk.documentId}) done`);
  } catch (err) {
    console.error(`[summarize] Chunk ${chunkId} failed:`, err.message);
    await prisma.chunk.updateMany({
      where: { id: chunkId },
      data: { summaryFailed: true },
    });
  } finally {
    inProgress.delete(chunkId);
  }
}

// Trigger summarization for the current chunk (lazy, on view)
// and pre-summarize the next chunk in background
async function triggerForDocument(documentId, currentIndex) {
  const chunks = await prisma.chunk.findMany({
    where: {
      documentId,
      orderIndex: { in: [currentIndex, currentIndex + 1] },
    },
    select: { id: true, orderIndex: true, isSummarized: true, summaryFailed: true },
  });

  const current = chunks.find(c => c.orderIndex === currentIndex);
  const next = chunks.find(c => c.orderIndex === currentIndex + 1);

  // Summarize current chunk — awaited so caller knows when it's done
  if (current && !current.isSummarized) {
    await summarizeChunk(current.id);
  }

  // Pre-summarize next chunk in background (don't await)
  if (next && !next.isSummarized && !inProgress.has(next.id)) {
    summarizeChunk(next.id).catch(err =>
      console.error(`[summarize] Pre-fetch next chunk failed:`, err.message)
    );
  }
}

// Retry all failed chunks for a document
async function retryFailed(documentId) {
  const failed = await prisma.chunk.findMany({
    where: { documentId, summaryFailed: true },
    orderBy: { orderIndex: 'asc' },
  });

  await prisma.chunk.updateMany({
    where: { documentId, summaryFailed: true },
    data: { summaryFailed: false },
  });

  for (const chunk of failed) {
    await summarizeChunk(chunk.id);
  }
}

module.exports = { summarizeChunk, triggerForDocument, retryFailed };
