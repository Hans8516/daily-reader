const pdfParse = require('pdf-parse');
const fs = require('fs');

const TARGET_WORDS_PER_CHUNK = 1500; // ~5 pages

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function chunkText(fullText) {
  // Split on double newlines (paragraph boundaries)
  const paragraphs = fullText
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(p => p.length > 0);

  const chunks = [];
  let currentChunk = [];
  let currentWordCount = 0;

  for (const paragraph of paragraphs) {
    const words = countWords(paragraph);

    // If adding this paragraph exceeds target and we already have content, cut here
    if (currentWordCount + words > TARGET_WORDS_PER_CHUNK && currentChunk.length > 0) {
      chunks.push(currentChunk.join('\n\n'));
      currentChunk = [];
      currentWordCount = 0;
    }

    currentChunk.push(paragraph);
    currentWordCount += words;

    // Hard cut if a single paragraph exceeds target on its own
    if (currentWordCount >= TARGET_WORDS_PER_CHUNK) {
      chunks.push(currentChunk.join('\n\n'));
      currentChunk = [];
      currentWordCount = 0;
    }
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk.join('\n\n'));
  }

  return chunks;
}

async function extractAndChunk(filepath) {
  const buffer = fs.readFileSync(filepath);
  const data = await pdfParse(buffer);
  const fullText = data.text;

  const rawChunks = chunkText(fullText);

  return rawChunks.map((chunkText, index) => ({
    orderIndex: index,
    chunkText,
  }));
}

module.exports = { extractAndChunk };
