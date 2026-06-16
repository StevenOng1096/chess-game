import { useState } from 'react';
import { ChessGame } from './ChessGame';
import { createGame, joinGame } from './socket';
import { GameState, PlayerColor } from './types';

type Screen = 'lobby' | 'game';

export default function App() {
  const [screen, setScreen] = useState<Screen>('lobby');
  const [playerName, setPlayerName] = useState('');
  const [joinId, setJoinId] = useState('');
  const [game, setGame] = useState<GameState | null>(null);
  const [myColor, setMyColor] = useState<PlayerColor>('w');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!playerName.trim()) {
      setError('Enter your name');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const created = await createGame(playerName.trim());
      setGame(created);
      setMyColor('w');
      setScreen('game');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create game');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!playerName.trim()) {
      setError('Enter your name');
      return;
    }
    if (!joinId.trim()) {
      setError('Enter a game ID');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const joined = await joinGame(joinId.trim().toLowerCase(), playerName.trim());
      setGame(joined);
      setMyColor('b');
      setScreen('game');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to join game');
    } finally {
      setLoading(false);
    }
  };

  const handleLeave = () => {
    setScreen('lobby');
    setGame(null);
    setJoinId('');
    setError('');
  };

  if (screen === 'game' && game) {
    return <ChessGame game={game} myColor={myColor} onLeave={handleLeave} />;
  }

  return (
    <div className="app">
      <div className="lobby">
        <header>
          <h1>♟ Chess Online</h1>
          <p>Play real-time chess with a friend over WebSocket</p>
        </header>

        <div className="lobby-card">
          <label htmlFor="name">Your name</label>
          <input
            id="name"
            type="text"
            placeholder="Enter your name"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            maxLength={24}
          />

          <div className="actions">
            <button className="btn primary" onClick={handleCreate} disabled={loading}>
              {loading ? 'Creating…' : 'Create game'}
            </button>
          </div>

          <div className="divider">
            <span>or join existing</span>
          </div>

          <label htmlFor="gameId">Game ID</label>
          <input
            id="gameId"
            type="text"
            placeholder="Paste game ID from host"
            value={joinId}
            onChange={(e) => setJoinId(e.target.value)}
          />

          <button className="btn primary" onClick={handleJoin} disabled={loading}>
            {loading ? 'Joining…' : 'Join game'}
          </button>

          {error && <p className="error">{error}</p>}
        </div>

        <footer className="lobby-footer">
          <p>
            <strong>How to play:</strong> Player 1 creates a game and shares the Game ID.
            Player 2 joins with that ID. White moves first.
          </p>
        </footer>
      </div>
    </div>
  );
}
