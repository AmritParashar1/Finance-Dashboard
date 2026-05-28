import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import dotenv from 'dotenv';
import { marketRouter } from './routes/market.js';
import { stocksRouter } from './routes/stocks.js';
import { newsRouter } from './routes/news.js';
import { startWebSocketServer } from './ws/wsServer.js';
import { initializeFromYahoo } from './services/nseService.js';

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
}));
app.use(express.json());

// Routes
app.use('/api/market', marketRouter);
app.use('/api/stocks', stocksRouter);
app.use('/api/news',   newsRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Create HTTP server
const server = createServer(app);
const wss    = new WebSocketServer({ server });

// ── Async startup: fetch real prices before accepting connections ─────────────
async function start() {
  await initializeFromYahoo();

  startWebSocketServer(wss);

  server.listen(PORT, () => {
    console.log(`\x1b[32m✓ NSE Intelligence Backend running on port ${PORT}\x1b[0m`);
    console.log(`\x1b[36m✓ WebSocket server active on ws://localhost:${PORT}\x1b[0m`);
  });
}

start();

export default app;
