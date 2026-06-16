import { io, Socket } from 'socket.io-client';
import { GameState } from './types';

const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:3001';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SERVER_URL, { transports: ['websocket', 'polling'] });
  }
  return socket;
}

export function createGame(playerName: string): Promise<GameState> {
  const s = getSocket();
  return new Promise((resolve, reject) => {
    const onCreated = (game: GameState) => {
      cleanup();
      resolve(game);
    };
    const onError = (err: { message: string }) => {
      cleanup();
      reject(new Error(err.message));
    };
    const cleanup = () => {
      s.off('gameCreated', onCreated);
      s.off('error', onError);
    };
    s.on('gameCreated', onCreated);
    s.on('error', onError);
    s.emit('createGame', { playerName });
  });
}

export function joinGame(gameId: string, playerName: string): Promise<GameState> {
  const s = getSocket();
  return new Promise((resolve, reject) => {
    const onStarted = (game: GameState) => {
      cleanup();
      resolve(game);
    };
    const onError = (err: { message: string }) => {
      cleanup();
      reject(new Error(err.message));
    };
    const cleanup = () => {
      s.off('gameStarted', onStarted);
      s.off('error', onError);
    };
    s.on('gameStarted', onStarted);
    s.on('error', onError);
    s.emit('joinGame', { gameId, playerName });
  });
}

export function makeMove(
  gameId: string,
  from: string,
  to: string,
  promotion?: 'q' | 'r' | 'b' | 'n',
): void {
  getSocket().emit('makeMove', { gameId, from, to, promotion });
}

export function leaveGame(gameId: string): void {
  getSocket().emit('leaveGame', { gameId });
}

export function onGameUpdate(callback: (game: GameState) => void): () => void {
  const s = getSocket();
  s.on('gameUpdate', callback);
  return () => s.off('gameUpdate', callback);
}

export function onMoveMade(
  callback: (data: { game: GameState; moveSan: string }) => void,
): () => void {
  const s = getSocket();
  s.on('moveMade', callback);
  return () => s.off('moveMade', callback);
}

export function onGameOver(callback: (game: GameState) => void): () => void {
  const s = getSocket();
  s.on('gameOver', callback);
  return () => s.off('gameOver', callback);
}

export function onError(callback: (err: { message: string }) => void): () => void {
  const s = getSocket();
  s.on('error', callback);
  return () => s.off('error', callback);
}
