import { useState } from 'react';
import type { ConnectionStatus } from '../obs/useObs.ts';

interface Props {
  status: ConnectionStatus;
  error?: string;
  onConnect: (password: string) => void;
}

export default function ConnectScreen({ status, error, onConnect }: Props) {
  const [password, setPassword] = useState('');
  return (
    <form
      className="connect"
      onSubmit={(e) => {
        e.preventDefault();
        onConnect(password);
      }}
    >
      <h1>CommeaDeck</h1>
      <p className="muted">
        Mot de passe du serveur WebSocket d’OBS
        <br />
        <small>(OBS → Outils → Paramètres du serveur WebSocket)</small>
      </p>
      <input
        type="password"
        autoComplete="current-password"
        placeholder="Mot de passe (vide si désactivé)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button className="btn btn--primary" type="submit" disabled={status === 'connecting'}>
        {status === 'connecting' ? 'Connexion…' : 'Se connecter'}
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
