# NSE Intelligence Dashboard 🇮🇳

> AI-Powered Real-Time NSE Market Analytics Platform

A premium, institutional-grade Indian stock market intelligence dashboard built with Next.js, Gemini AI, TradingView Charts, and WebSockets.

---

## ⚡ Quick Start

### 1. Add Your Gemini API Key

Open `backend/.env` and replace the placeholder:

```
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

### 2. Start Both Servers

```bash
npm run dev
```

This starts:
- **Backend** on `http://localhost:3001` (Express + WebSocket)
- **Frontend** on `http://localhost:3000` (Next.js)

### 3. Open the Dashboard

Visit → [http://localhost:3000](http://localhost:3000)

---

## 🧠 Features

| Section | Description |
|---|---|
| **Market Overview** | Live NIFTY 50, BANK NIFTY, FINNIFTY, SENSEX, India VIX • Top Gainers/Losers • Market Breadth |
| **AI Intelligence Feed** | Gemini-powered real-time market insights with confidence scores |
| **Stock Explorer** | TradingView candlestick charts • MA20/50 • VWAP • RSI • Live OHLC |
| **Sector Heatmap** | Dynamic color-intensity treemap with sector ranking |
| **Portfolio Simulator** | Virtual ₹10L trading • Real-time PnL • Diversification scoring |
| **Sentiment Engine** | Animated Fear/Greed gauge • Bull/Bear ratio • Sector momentum |
| **News & AI** | Financial news with AI summaries and sentiment scores |
| **Command Palette** | `Ctrl+K` — fuzzy search stocks, sections, and actions |

---

## 🏗️ Architecture

```
Financial Dashboard/
├── frontend/     Next.js 14 + Tailwind v4 + Framer Motion + TradingView Charts
├── backend/      Node.js + Express + WebSocket (ws) + Gemini AI
└── package.json  Root runner (concurrently)
```

### Real-Time Data Flow

```
NSE India APIs → Backend → GBM Tick Simulator → WebSocket → Frontend Store → UI
                         ↓
                   Gemini AI Insights → WebSocket → AI Feed
```

---

## 🔑 Environment Variables

### `backend/.env`
```
GEMINI_API_KEY=your_key_here
PORT=3001
```

### `frontend/.env.local`
```
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001
```

---

## 🎨 Design System

- **Theme**: Dark fintech — `#080A0E` base
- **Accent Green**: `#00D68F` (bullish)
- **Accent Red**: `#FF3B5C` (bearish)
- **Accent Blue**: `#4A9EFF` (primary actions)
- **Typography**: Inter (UI) + JetBrains Mono (data)
- **Motion**: Framer Motion spring animations

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/market/overview` | Indices, gainers, losers, breadth |
| GET | `/api/market/sectors` | Sector performance |
| GET | `/api/market/status` | Market open/closed |
| GET | `/api/stocks/list` | All tracked stocks |
| GET | `/api/stocks/:symbol` | Single stock data |
| GET | `/api/stocks/:symbol/candles` | Candlestick data |
| GET | `/api/news` | News with AI summaries |
| WS | `ws://localhost:3001` | Real-time tick, breadth, insights |

---

## ⚙️ Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS v4, Framer Motion, Zustand, TradingView Lightweight Charts v5, Lucide Icons
- **Backend**: Node.js, Express, ws (WebSocket), @google/generative-ai (Gemini)
- **Data**: NSE India public API + GBM tick simulation fallback
