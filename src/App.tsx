import { useEffect, useState } from 'react';
import { getSavedPassword, useObs } from './obs/useObs.ts';
import ConnectScreen from './components/ConnectScreen.tsx';
import ControlBar from './components/ControlBar.tsx';
import SceneGrid from './components/SceneGrid.tsx';
import AudioPanel from './components/AudioPanel.tsx';

export default function App() {
  const { state, visibleAudio, connect, disconnect, actions } = useObs();
  const [started, setStarted] = useState(false);

  // Auto-connect with the saved password.
  useEffect(() => {
    const saved = getSavedPassword();
    if (saved !== null) {
      setStarted(true);
      connect(saved);
    }
  }, [connect]);

  const showConnect = !started || (state.status === 'error' && state.error === 'Mot de passe incorrect');
  const hasData = state.scenes.length > 0;

  if (showConnect || (!hasData && state.status === 'idle')) {
    return (
      <ConnectScreen
        status={state.status}
        error={state.error}
        onConnect={(pwd) => {
          setStarted(true);
          connect(pwd);
        }}
      />
    );
  }

  return (
    <div className="app">
      <header className="header">
        <span className={`dot dot--${state.status}`} />
        <h1>CommeaDeck</h1>
        <button
          className="link"
          onClick={() => {
            setStarted(false);
            disconnect();
          }}
        >
          Déconnecter
        </button>
      </header>

      {state.status !== 'connected' && (
        <div className="banner">{state.status === 'connecting' ? 'Connexion à OBS…' : state.error}</div>
      )}
      {state.status === 'connected' && state.error && <div className="banner banner--warn">{state.error}</div>}

      <ControlBar state={state} actions={actions} />
      <SceneGrid state={state} actions={actions} />
      <AudioPanel audio={visibleAudio} onToggle={actions.toggleMute} />
    </div>
  );
}
