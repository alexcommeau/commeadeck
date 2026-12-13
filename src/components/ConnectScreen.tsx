import { useState } from 'react';
import type { ConnectionStatus } from '../obs/useObs.ts';

interface Props {
  status: ConnectionStatus;
  error?: string;
  onConnect: (password: string) => void;
}

export default function ConnectScreen({ status, error, onConnect }: Props) {
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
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
      <div className="password">
        <input
          type={visible ? 'text' : 'password'}
          autoComplete="current-password"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Mot de passe (vide si désactivé)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="button"
          className="password__toggle"
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? 'Masquer' : 'Afficher'}
        </button>
      </div>
      <button className="btn btn--primary" type="submit" disabled={status === 'connecting'}>
        {status === 'connecting' ? 'Connexion…' : 'Se connecter'}
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
