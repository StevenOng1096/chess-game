# Chess Online

Real-time multiplayer chess with **NestJS** (WebSocket) and **React**.

## Stack

| Layer  | Tech |
|--------|------|
| Server | NestJS + Socket.IO + chess.js |
| Client | React + Vite + react-chessboard + chess.js |

Piece images come from [react-chessboard](https://github.com/Clariity/react-chessboard), which uses high-quality SVG chess pieces (CBurnett style).

## Quick start

### 1. Server

```bash
cd server
npm install
npm run start:dev
```

Runs on **http://localhost:3001**

### 2. Client

```bash
cd client
npm install
npm run dev
```

Runs on **http://localhost:5173**

Open two browser tabs (or two devices on the same network) to play.

## How to play

1. **Player 1** — Enter your name → **Create game**
2. Share the **Game ID** shown in the sidebar (e.g. `a3f2b1c9`)
3. **Player 2** — Enter name + Game ID → **Join game**
4. Drag pieces to move. White goes first. Moves are validated on the server.

## Environment

Optional client env var:

```env
VITE_SERVER_URL=http://localhost:3001
```

## Project structure

```
chess-app/
├── server/          # NestJS WebSocket API
│   └── src/chess/   # Game logic & gateway
└── client/          # React UI
    └── src/         # Board, lobby, socket client
```
