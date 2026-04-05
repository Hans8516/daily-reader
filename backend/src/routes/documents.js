const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const prisma = require('../db/prisma');
const authMiddleware = require('../middleware/auth');
const { extractAndChunk } = require('../services/pdfService');
const { summarizeDocument } = require('../services/summaryService');

const router = express.Router();

// All document routes require auth
router.use(authMiddleware);

// Multer config — save to uploads/ with original name + timestamp
const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', '..', 'uploads'),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`;
    cb(null, unique);
  },
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(new Error('Only PDF files are allowed'));
    }
    cb(null, true);
  },
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

// POST /api/documents/upload
router.post('/upload', upload.single('pdf'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No PDF file uploaded' });
  }

  const title = req.body.title || req.file.originalname.replace('.pdf', '');
  const filepath = req.file.path;

  try {
    // Extract text and create chunks
    const chunks = await extractAndChunk(filepath);

    if (chunks.length === 0) {
      fs.unlinkSync(filepath);
      return res.status(422).json({ error: 'Could not extract text from PDF' });
    }

    // Create document record
    const document = await prisma.document.create({
      data: {
        userId: req.user.id,
        title,
        filename: req.file.originalname,
        filepath,
        totalChunks: chunks.length,
        chunks: {
          create: chunks.map(c => ({
            chunkText: c.chunkText,
            orderIndex: c.orderIndex,
          })),
        },
      },
    });

    // Create progress tracker for this user + document
    await prisma.progress.create({
      data: {
        userId: req.user.id,
        documentId: document.id,
        currentIndex: 0,
      },
    });

    // Kick off async summarization (does not block response)
    summarizeDocument(document.id).catch(err =>
      console.error(`[upload] summarization error for doc ${document.id}:`, err)
    );

    res.status(201).json({
      id: document.id,
      title: document.title,
      totalChunks: document.totalChunks,
      message: 'PDF uploaded. Summarization running in background.',
    });
  } catch (err) {
    console.error('[documents/upload]', err);
    if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// GET /api/documents — list user's documents with progress
router.get('/', async (req, res) => {
  try {
    const documents = await prisma.document.findMany({
      where: { userId: req.user.id },
      include: { progress: true },
      orderBy: { createdAt: 'desc' },
    });

    const result = documents.map(doc => ({
      id: doc.id,
      title: doc.title,
      filename: doc.filename,
      totalChunks: doc.totalChunks,
      createdAt: doc.createdAt,
      currentIndex: doc.progress?.currentIndex ?? 0,
      isComplete: (doc.progress?.currentIndex ?? 0) >= doc.totalChunks,
    }));

    res.json(result);
  } catch (err) {
    console.error('[documents/list]', err);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// GET /api/documents/:id/current — get user's current chunk for a document
router.get('/:id/current', async (req, res) => {
  const documentId = parseInt(req.params.id);

  try {
    const document = await prisma.document.findFirst({
      where: { id: documentId, userId: req.user.id },
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const progress = await prisma.progress.findUnique({
      where: { documentId },
    });

    const currentIndex = progress?.currentIndex ?? 0;

    if (currentIndex >= document.totalChunks) {
      return res.json({ finished: true, totalChunks: document.totalChunks });
    }

    const chunk = await prisma.chunk.findFirst({
      where: { documentId, orderIndex: currentIndex },
    });

    if (!chunk) {
      return res.status(404).json({ error: 'Chunk not found' });
    }

    res.json({
      chunkId: chunk.id,
      orderIndex: chunk.orderIndex,
      totalChunks: document.totalChunks,
      chunkText: chunk.chunkText,
      summary: chunk.summary,
      isSummarized: chunk.isSummarized,
      finished: false,
    });
  } catch (err) {
    console.error('[documents/current]', err);
    res.status(500).json({ error: 'Failed to fetch current chunk' });
  }
});

// POST /api/documents/:id/mark-read — advance to next chunk
router.post('/:id/mark-read', async (req, res) => {
  const documentId = parseInt(req.params.id);

  try {
    const document = await prisma.document.findFirst({
      where: { id: documentId, userId: req.user.id },
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const progress = await prisma.progress.findUnique({ where: { documentId } });
    const currentIndex = progress?.currentIndex ?? 0;

    if (currentIndex >= document.totalChunks) {
      return res.json({ finished: true, currentIndex, totalChunks: document.totalChunks });
    }

    const nextIndex = currentIndex + 1;
    await prisma.progress.update({
      where: { documentId },
      data: { currentIndex: nextIndex },
    });

    res.json({
      currentIndex: nextIndex,
      totalChunks: document.totalChunks,
      finished: nextIndex >= document.totalChunks,
    });
  } catch (err) {
    console.error('[documents/mark-read]', err);
    res.status(500).json({ error: 'Failed to mark as read' });
  }
});

// GET /api/documents/:id/progress
router.get('/:id/progress', async (req, res) => {
  const documentId = parseInt(req.params.id);

  try {
    const document = await prisma.document.findFirst({
      where: { id: documentId, userId: req.user.id },
      include: { progress: true },
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const currentIndex = document.progress?.currentIndex ?? 0;
    res.json({
      documentId,
      title: document.title,
      currentIndex,
      totalChunks: document.totalChunks,
      percentComplete: Math.round((currentIndex / document.totalChunks) * 100),
      isComplete: currentIndex >= document.totalChunks,
    });
  } catch (err) {
    console.error('[documents/progress]', err);
    res.status(500).json({ error: 'Failed to fetch progress' });
  }
});

module.exports = router;
