import type { AudioInput } from '../obs/useObs.ts';

export default function AudioPanel({ audio, onToggle }: { audio: AudioInput[]; onToggle: (name: string) => void }) {
  if (!audio.length) return null;
  return (
    <section>
      <h2 className="section-title">Audio</h2>
      <div className="grid">
        {audio.map((a) => (
          <button key={a.name} className={`btn btn--audio ${a.muted ? 'is-muted' : ''}`} onClick={() => onToggle(a.name)}>
            <span className="btn__icon">{a.muted ? '🔇' : '🔊'}</span>
            <span className="btn__label">{a.name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
