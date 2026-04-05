const prisma = require('../db/prisma');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma3:4b';

async function summarizeText(chunkText) {
  const prompt = `Summarize the following text into 5-8 concise bullet points.
Retain key ideas, include examples if present, avoid oversimplification.
Output ONLY the bullet points, each starting with "• ".

Text:
${chunkText}

Summary:`;

  const response = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.response.trim();
}

// Runs async after upload — processes chunks sequentially and updates DB
async function summarizeDocument(documentId) {
  const chunks = await prisma.chunk.findMany({
    where: { documentId, isSummarized: false },
    orderBy: { orderIndex: 'asc' },
  });

  console.log(`[summarize] Starting summarization for document ${documentId} — ${chunks.length} chunks`);

  for (const chunk of chunks) {
    try {
      const summary = await summarizeText(chunk.chunkText);
      await prisma.chunk.update({
        where: { id: chunk.id },
        data: { summary, isSummarized: true },
      });
      console.log(`[summarize] Chunk ${chunk.orderIndex + 1}/${chunks.length} done`);
    } catch (err) {
      console.error(`[summarize] Failed chunk ${chunk.id}:`, err.message);
      // Continue with remaining chunks even if one fails
    }
  }

  console.log(`[summarize] Document ${documentId} summarization complete`);
}

module.exports = { summarizeDocument, summarizeText };
