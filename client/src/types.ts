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
