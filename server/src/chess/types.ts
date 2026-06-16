export type PlayerColor = 'w' | 'b';

export interface GamePlayer {
  socketId: string;
  color: PlayerColor;
  name: string;
}

export type GameEndReason =
  | 'checkmate'
  | 'draw'
  | 'disconnect'
  | 'opponent_left'
  | null;

export interface GameState {
  id: string;
  fen: string;
  players: Partial<Record<PlayerColor, GamePlayer>>;
  status: 'waiting' | 'active' | 'finished';
  winner: PlayerColor | 'draw' | null;
  endReason: GameEndReason;
  lastMove: string | null;
}

export interface MovePayload {
  gameId: string;
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface CreateGamePayload {
  playerName: string;
}

export interface JoinGamePayload {
  gameId: string;
  playerName: string;
}
