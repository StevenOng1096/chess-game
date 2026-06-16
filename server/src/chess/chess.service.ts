import { Injectable } from '@nestjs/common';
import { Chess } from 'chess.js';
import { randomBytes } from 'crypto';
import {
  CreateGamePayload,
  GameState,
  JoinGamePayload,
  MovePayload,
  PlayerColor,
} from './types';

export interface MoveResult {
  success: boolean;
  error?: string;
  game?: GameState;
  moveSan?: string;
}

@Injectable()
export class ChessService {
  private games = new Map<string, { chess: Chess; state: GameState }>();

  createGame(payload: CreateGamePayload, socketId: string): GameState {
    const id = randomBytes(4).toString('hex');
    const chess = new Chess();
    const state: GameState = {
      id,
      fen: chess.fen(),
      players: {
        w: { socketId, color: 'w', name: payload.playerName },
      },
      status: 'waiting',
      winner: null,
      endReason: null,
      lastMove: null,
    };
    this.games.set(id, { chess, state });
    return state;
  }

  joinGame(payload: JoinGamePayload, socketId: string): MoveResult {
    const entry = this.games.get(payload.gameId);
    if (!entry) {
      return { success: false, error: 'Game not found' };
    }
    if (entry.state.players.b) {
      return { success: false, error: 'Game is full' };
    }
    if (entry.state.status !== 'waiting') {
      return { success: false, error: 'Game already started' };
    }

    entry.state.players.b = {
      socketId,
      color: 'b',
      name: payload.playerName,
    };
    entry.state.status = 'active';
    return { success: true, game: entry.state };
  }

  getGame(gameId: string): GameState | undefined {
    return this.games.get(gameId)?.state;
  }

  getPlayerColor(gameId: string, socketId: string): PlayerColor | null {
    const entry = this.games.get(gameId);
    if (!entry) return null;
    for (const color of ['w', 'b'] as PlayerColor[]) {
      if (entry.state.players[color]?.socketId === socketId) {
        return color;
      }
    }
    return null;
  }

  makeMove(payload: MovePayload, socketId: string): MoveResult {
    const entry = this.games.get(payload.gameId);
    if (!entry) {
      return { success: false, error: 'Game not found' };
    }

    const { chess, state } = entry;
    if (state.status !== 'active') {
      return { success: false, error: 'Game is not active' };
    }

    const playerColor = this.getPlayerColor(payload.gameId, socketId);
    if (!playerColor) {
      return { success: false, error: 'You are not in this game' };
    }

    const turn = chess.turn();
    if (turn !== playerColor) {
      return { success: false, error: 'Not your turn' };
    }

    try {
      const move = chess.move({
        from: payload.from,
        to: payload.to,
        promotion: payload.promotion ?? 'q',
      });
      if (!move) {
        return { success: false, error: 'Invalid move' };
      }

      state.fen = chess.fen();
      state.lastMove = move.san;

      if (chess.isGameOver()) {
        state.status = 'finished';
        if (chess.isCheckmate()) {
          state.winner = turn;
          state.endReason = 'checkmate';
        } else {
          state.winner = 'draw';
          state.endReason = 'draw';
        }
      }

      return { success: true, game: state, moveSan: move.san };
    } catch {
      return { success: false, error: 'Invalid move' };
    }
  }

  leaveGame(gameId: string, socketId: string): MoveResult {
    const entry = this.games.get(gameId);
    if (!entry) {
      return { success: false, error: 'Game not found' };
    }

    const playerColor = this.getPlayerColor(gameId, socketId);
    if (!playerColor) {
      return { success: false, error: 'You are not in this game' };
    }

    delete entry.state.players[playerColor];

    if (entry.state.status === 'active') {
      entry.state.status = 'finished';
      entry.state.endReason = 'opponent_left';
      const remaining = entry.state.players.w ?? entry.state.players.b;
      entry.state.winner = remaining?.color ?? null;
    } else if (entry.state.status === 'waiting') {
      this.games.delete(gameId);
    }

    return { success: true, game: entry.state };
  }

  removePlayer(socketId: string): GameState[] {
    const affected: GameState[] = [];

    for (const [gameId, entry] of this.games) {
      const { state } = entry;
      let removed = false;

      for (const color of ['w', 'b'] as PlayerColor[]) {
        if (state.players[color]?.socketId === socketId) {
          delete state.players[color];
          removed = true;
        }
      }

      if (!removed) continue;

      if (state.status === 'active') {
        state.status = 'finished';
        state.endReason = 'disconnect';
        const remaining = state.players.w ?? state.players.b;
        state.winner = remaining?.color ?? null;
        affected.push(state);
      } else if (state.status === 'waiting') {
        this.games.delete(gameId);
      }
    }

    return affected;
  }
}
