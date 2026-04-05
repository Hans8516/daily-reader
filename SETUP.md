# Daily Reader — Setup Guide

## Prerequisites
- Node.js 18+
- PostgreSQL (local or Docker)
- Ollama installed with Gemma 4 pulled

## 1. Ollama Setup
```bash
# Install Ollama from https://ollama.com
ollama pull gemma3:4b
# Ollama server starts automatically, or run:
ollama serve
```

## 2. PostgreSQL Setup
```bash
# Option A: Local PostgreSQL
createdb daily_reader

# Option B: Docker
docker run --name daily-reader-db -e POSTGRES_PASSWORD=password -e POSTGRES_DB=daily_reader -p 5432:5432 -d postgres:16
```

## 3. Backend Setup
```bash
cd backend

# Configure environment
cp .env.example .env
# Edit .env with your DB credentials + a JWT secret

# Install dependencies
npm install

# Run DB migrations
npx prisma migrate dev --name init

# Start dev server
npm run dev
# → http://localhost:3001
```

## 4. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
# → http://localhost:5173
```

## 5. Verify
1. Open http://localhost:5173
2. Register an account
3. Upload a PDF
4. Wait a moment for Ollama to summarize (check backend logs)
5. Open the document → see today's chunk summary
6. Click "Mark as Read" → next chunk loads

---

## V1.5 Roadmap
- Email delivery: configure Nodemailer in `backend/src/services/deliveryService.js`
- WhatsApp: configure Twilio in `deliveryService.js`
- Cron scheduling: add `node-cron` job in `backend/src/index.js`
- Streak tracking: uncomment fields in `prisma/schema.prisma` + migrate
