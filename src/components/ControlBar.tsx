import { useEffect, useState } from 'react';
import type { ObsState, useObs } from '../obs/useObs.ts';

type Actions = ReturnType<typeof useObs>['actions'];

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export default function ControlBar({ state, actions }: { state: ObsState; actions: Actions }) {
  const now = useNow(state.streaming || state.recording);

  return (
    <section className="controls">
      <button
        className={`btn btn--control ${state.streaming ? 'is-live' : ''}`}
        onClick={() => {
          if (state.streaming && !confirm('Arrêter le stream ?')) return;
          void actions.toggleStream();
        }}
      >
        <span className="btn__label">{state.streaming ? 'EN DIRECT' : 'Stream'}</span>
        <span className="btn__sub">
          {state.streaming && state.streamStartedAt ? formatDuration(now - state.streamStartedAt) : 'Démarrer'}
        </span>
      </button>

      <button
        className={`btn btn--control ${state.recording ? 'is-rec' : ''}`}
        onClick={() => {
          if (state.recording && !confirm('Arrêter l’enregistrement ?')) return;
          void actions.toggleRecord();
        }}
      >
        <span className="btn__label">{state.recording ? '● REC' : 'Rec'}</span>
        <span className="btn__sub">
          {state.recording && state.recordStartedAt ? formatDuration(now - state.recordStartedAt) : 'Démarrer'}
        </span>
      </button>

      <button
        className={`btn btn--control ${state.studioMode ? 'is-on' : ''}`}
        onClick={() => void actions.setStudioMode(!state.studioMode)}
      >
        <span className="btn__label">Studio</span>
        <span className="btn__sub">{state.studioMode ? 'Activé' : 'Désactivé'}</span>
      </button>
    </section>
  );
}
