import type { ObsState, useObs } from '../obs/useObs.ts';

type Actions = ReturnType<typeof useObs>['actions'];

export default function SceneGrid({ state, actions }: { state: ObsState; actions: Actions }) {
  const { scenes, programScene, previewScene, studioMode } = state;
  return (
    <section>
      <h2 className="section-title">Scènes</h2>
      {studioMode && (
        <button
          className="btn btn--transition"
          disabled={!previewScene || previewScene === programScene}
          onClick={() => void actions.transition()}
        >
          Transition → {previewScene ?? '—'}
        </button>
      )}
      <div className="grid">
        {scenes.map((name) => {
          const isProgram = name === programScene;
          const isPreview = studioMode && name === previewScene;
          return (
            <button
              key={name}
              className={`btn btn--scene ${isProgram ? 'is-program' : ''} ${isPreview ? 'is-preview' : ''}`}
              onClick={() => void actions.selectScene(name)}
            >
              <span className="btn__label">{name}</span>
              {isProgram && <span className="tag tag--program">PROGRAM</span>}
              {isPreview && <span className="tag tag--preview">PREVIEW</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
