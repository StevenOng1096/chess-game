import { useCallback, useEffect, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess, Square } from 'chess.js';
import { GameState, PlayerColor } from './types';
import {
  leaveGame as emitLeaveGame,
  makeMove as emitMove,
  onError,
  onGameOver,
  onGameUpdate,
  onMoveMade,
} from './socket';

interface ChessGameProps {
  game: GameState;
  myColor: PlayerColor;
  onLeave: () => void;
}

function getEndMessage(game: GameState, myColor: PlayerColor): string {
  if (game.winner === 'draw') {
    return 'Game ended in a draw.';
  }

  if (game.winner === myColor) {
    if (game.endReason === 'disconnect') {
      return 'You win! Your opponent disconnected.';
    }
    if (game.endReason === 'opponent_left') {
      return 'You win! Your opponent quit.';
    }
    return 'You win!';
  }

  if (game.winner) {
    const winnerName =
      game.players[game.winner]?.name ??
      (game.winner === 'w' ? 'White' : 'Black');
    return `${winnerName} wins!`;
  }

  return 'Game over.';
}

export function ChessGame({ game: initialGame, myColor, onLeave }: ChessGameProps) {
  const [game, setGame] = useState(initialGame);
  const [chess] = useState(() => new Chess(initialGame.fen));
  const [fen, setFen] = useState(initialGame.fen);
  const [statusMessage, setStatusMessage] = useState('');
  const [moveHistory, setMoveHistory] = useState<string[]>([]);

  const isMyTurn = chess.turn() === myColor;
  const isActive = game.status === 'active';
  const isFinished = game.status === 'finished';
  const canMove = isActive && isMyTurn;

  const applyGameEnd = useCallback(
    (updated: GameState) => {
      setGame(updated);
      if (updated.status === 'finished') {
        setStatusMessage(getEndMessage(updated, myColor));
      }
    },
    [myColor],
  );

  useEffect(() => {
    chess.load(game.fen);
    setFen(game.fen);
  }, [chess, game.fen]);

  useEffect(() => {
    const unsubUpdate = onGameUpdate((updated) => {
      if (updated.id !== game.id) return;
      if (updated.status === 'finished') {
        applyGameEnd(updated);
      } else {
        setGame(updated);
      }
    });

    const unsubMove = onMoveMade(({ game: updated, moveSan }) => {
      if (updated.id !== game.id) return;
      setGame(updated);
      setMoveHistory((prev) => [...prev, moveSan]);
    });

    const unsubOver = onGameOver((updated) => {
      if (updated.id !== game.id) return;
      applyGameEnd(updated);
    });

    const unsubError = onError((err) => setStatusMessage(err.message));

    return () => {
      unsubUpdate();
      unsubMove();
      unsubOver();
      unsubError();
    };
  }, [game.id, applyGameEnd]);

  const onDrop = useCallback(
    (sourceSquare: Square, targetSquare: Square): boolean => {
      if (!canMove) return false;

      const moves = chess.moves({ square: sourceSquare, verbose: true });
      const isPromotion = moves.some(
        (m) => m.from === sourceSquare && m.to === targetSquare && m.promotion,
      );

      emitMove(
        game.id,
        sourceSquare,
        targetSquare,
        isPromotion ? 'q' : undefined,
      );
      return true;
    },
    [canMove, chess, game.id],
  );

  const handleQuit = () => {
    emitLeaveGame(game.id);
    onLeave();
  };

  const opponent = myColor === 'w' ? game.players.b : game.players.w;
  const me = game.players[myColor];

  const turnLabel = !isActive
    ? game.status === 'waiting'
      ? 'Waiting for opponent…'
      : statusMessage || 'Game over'
    : isMyTurn
      ? 'Your turn'
      : `${opponent?.name ?? 'Opponent'}'s turn`;

  return (
    <div className="game-layout">
      <aside className="sidebar">
        <div className="panel">
          <h2>Game</h2>
          <div className="game-id-row">
            <code className="game-id">{game.id}</code>
            <button
              type="button"
              className="btn-copy"
              title="Copy game ID"
              onClick={() => navigator.clipboard.writeText(game.id)}
            >
              Copy
            </button>
          </div>
          {game.status === 'waiting' && (
            <p className="share-hint">Share this ID so your opponent can join.</p>
          )}
          <div className="player-row you">
            <span className="piece-dot">{myColor === 'w' ? '♔' : '♚'}</span>
            <div>
              <strong>{me?.name ?? 'You'}</strong>
              <span className="muted">You ({myColor === 'w' ? 'White' : 'Black'})</span>
            </div>
          </div>
          <div className="player-row">
            <span className="piece-dot">{myColor === 'w' ? '♚' : '♔'}</span>
            <div>
              <strong>{opponent?.name ?? 'Waiting…'}</strong>
              <span className="muted">
                {opponent ? (myColor === 'w' ? 'Black' : 'White') : '—'}
              </span>
            </div>
          </div>
        </div>

        <div className="panel status-panel">
          <p className={`status ${isMyTurn && isActive ? 'active-turn' : ''}`}>
            {turnLabel}
          </p>
          {isFinished && statusMessage && (
            <p className="result">{statusMessage}</p>
          )}
        </div>

        {moveHistory.length > 0 && (
          <div className="panel moves-panel">
            <h3>Moves</h3>
            <div className="move-list">
              {moveHistory.map((move, i) => (
                <span key={i} className="move-tag">
                  {Math.floor(i / 2) + 1}.{i % 2 === 0 ? '' : '.. '}
                  {move}
                </span>
              ))}
            </div>
          </div>
        )}

        {isFinished ? (
          <button className="btn primary" onClick={onLeave}>
            Back to main menu
          </button>
        ) : (
          <button className="btn secondary" onClick={handleQuit}>
            Quit game
          </button>
        )}
      </aside>

      <div className="board-wrap">
        <Chessboard
          position={fen}
          onPieceDrop={onDrop}
          boardOrientation={myColor === 'w' ? 'white' : 'black'}
          arePiecesDraggable={canMove}
          customDarkSquareStyle={{ backgroundColor: '#769656' }}
          customLightSquareStyle={{ backgroundColor: '#eeeed2' }}
        />
      </div>
    </div>
  );
}
