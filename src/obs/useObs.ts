import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import OBSWebSocket, { EventSubscription, OBSWebSocketError } from 'obs-websocket-js/json';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';

export interface AudioInput {
  name: string;
  muted: boolean;
  /** Global audio device (Settings → Audio in OBS): present in every scene. */
  global: boolean;
}

export interface ObsState {
  status: ConnectionStatus;
  error?: string;
  scenes: string[];
  programScene?: string;
  previewScene?: string;
  studioMode: boolean;
  streaming: boolean;
  /** Date.now() at which the stream started (approximation from outputDuration). */
  streamStartedAt?: number;
  recording: boolean;
  recordStartedAt?: number;
  /** Every audio capture input in OBS. */
  audio: AudioInput[];
  /** Sources used by the program scene, nested scenes and groups included. */
  programSources: string[];
}

interface SceneItem {
  sourceName: string;
  sourceType?: string;
  isGroup?: boolean | null;
}

const PASSWORD_KEY = 'commeadeck.password';
// Close code sent by obs-websocket when the password is wrong.
const AUTH_FAILED = 4009;
const AUDIO_KIND = /wasapi|coreaudio|pulse|alsa|jack|sndio|audio/i;

const initialState: ObsState = {
  status: 'idle',
  scenes: [],
  studioMode: false,
  streaming: false,
  recording: false,
  audio: [],
  programSources: [],
};

function obsUrl() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${location.host}/obs`;
}

export function getSavedPassword(): string | null {
  return localStorage.getItem(PASSWORD_KEY);
}

export function useObs() {
  const obsRef = useRef<OBSWebSocket>(null as unknown as OBSWebSocket);
  if (!obsRef.current) obsRef.current = new OBSWebSocket();
  const obs = obsRef.current;

  const [state, setState] = useState<ObsState>(initialState);
  const patch = useCallback((p: Partial<ObsState>) => setState((s) => ({ ...s, ...p })), []);

  const wantConnected = useRef(false);
  const password = useRef<string | undefined>(undefined);
  const retryDelay = useRef(1000);
  const retryTimer = useRef<number | undefined>(undefined);

  const programRef = useRef<string | undefined>(undefined);
  const sourcesRequest = useRef(0);

  // Collects every source of a scene, walking into nested scenes and groups.
  const loadProgramSources = useCallback(
    async (sceneName: string | undefined) => {
      programRef.current = sceneName;
      const request = ++sourcesRequest.current;
      if (!sceneName) return patch({ programSources: [] });
      const found = new Set<string>();
      const visited = new Set<string>();
      const walk = async (name: string, isGroup: boolean) => {
        if (visited.has(name)) return;
        visited.add(name);
        const { sceneItems } = isGroup
          ? await obs.call('GetGroupSceneItemList', { sceneName: name })
          : await obs.call('GetSceneItemList', { sceneName: name });
        for (const item of sceneItems as unknown as SceneItem[]) {
          found.add(item.sourceName);
          if (item.isGroup) await walk(item.sourceName, true);
          else if (item.sourceType === 'OBS_SOURCE_TYPE_SCENE') await walk(item.sourceName, false);
        }
      };
      await walk(sceneName, false);
      // Ignore the result if the program scene changed in the meantime.
      if (request === sourcesRequest.current) patch({ programSources: [...found] });
    },
    [obs, patch],
  );

  const loadScenes = useCallback(async () => {
    const res = await obs.call('GetSceneList');
    // OBS returns scenes bottom-to-top; reverse to match the OBS UI order.
    const scenes = (res.scenes as { sceneName: string }[]).map((s) => s.sceneName).reverse();
    patch({
      scenes,
      programScene: res.currentProgramSceneName,
      previewScene: res.currentPreviewSceneName || undefined,
    });
    await loadProgramSources(res.currentProgramSceneName);
  }, [obs, patch, loadProgramSources]);

  const loadAudio = useCallback(async () => {
    const [{ inputs }, special] = await Promise.all([obs.call('GetInputList'), obs.call('GetSpecialInputs')]);
    const specialNames = new Set(Object.values(special).filter(Boolean) as string[]);
    const names = (inputs as { inputName: string; inputKind: string }[])
      .filter((i) => specialNames.has(i.inputName) || AUDIO_KIND.test(i.inputKind))
      .map((i) => i.inputName);
    const audio = await Promise.all(
      names.map(async (name) => {
        const { inputMuted } = await obs.call('GetInputMute', { inputName: name });
        return { name, muted: inputMuted, global: specialNames.has(name) };
      }),
    );
    patch({ audio });
  }, [obs, patch]);

  const loadAll = useCallback(async () => {
    const [studio, stream, record] = await Promise.all([
      obs.call('GetStudioModeEnabled'),
      obs.call('GetStreamStatus'),
      obs.call('GetRecordStatus'),
    ]);
    const now = Date.now();
    patch({
      studioMode: studio.studioModeEnabled,
      streaming: stream.outputActive,
      streamStartedAt: stream.outputActive ? now - stream.outputDuration : undefined,
      recording: record.outputActive,
      recordStartedAt: record.outputActive ? now - record.outputDuration : undefined,
    });
    await Promise.all([loadScenes(), loadAudio()]);
  }, [obs, patch, loadScenes, loadAudio]);

  const doConnect = useCallback(async () => {
    window.clearTimeout(retryTimer.current);
    if (!wantConnected.current) return;
    patch({ status: 'connecting', error: undefined });
    try {
      await obs.connect(obsUrl(), password.current || undefined, {
        eventSubscriptions: EventSubscription.All,
      });
      retryDelay.current = 1000;
      await loadAll();
      patch({ status: 'connected' });
    } catch (e) {
      // ConnectionClosed handler takes care of retrying.
      const err = e as OBSWebSocketError;
      if (err.code === AUTH_FAILED) {
        wantConnected.current = false;
        patch({ status: 'error', error: 'Mot de passe incorrect' });
      } else {
        patch({ status: 'error', error: 'OBS injoignable — nouvelle tentative…' });
      }
    }
  }, [obs, patch, loadAll]);

  // Event subscriptions (registered once).
  useEffect(() => {
    const onClosed = (err: OBSWebSocketError) => {
      if (err.code === AUTH_FAILED) {
        wantConnected.current = false;
        patch({ status: 'error', error: 'Mot de passe incorrect' });
        return;
      }
      if (!wantConnected.current) {
        patch({ status: 'idle' });
        return;
      }
      patch({ status: 'error', error: 'OBS injoignable — nouvelle tentative…' });
      window.clearTimeout(retryTimer.current);
      retryTimer.current = window.setTimeout(doConnect, retryDelay.current);
      retryDelay.current = Math.min(retryDelay.current * 2, 5000);
    };

    // Refreshes triggered by events: a failure (e.g. a scene deleted meanwhile) must not crash the app.
    const quiet = (p: Promise<unknown>) => void p.catch((e) => console.warn('[obs]', e));
    const reloadProgramSources = () => quiet(loadProgramSources(programRef.current));

    const handlers = {
      ConnectionClosed: onClosed,
      CurrentProgramSceneChanged: ({ sceneName }: { sceneName: string }) => {
        patch({ programScene: sceneName });
        quiet(loadProgramSources(sceneName));
      },
      CurrentPreviewSceneChanged: ({ sceneName }: { sceneName: string }) => patch({ previewScene: sceneName }),
      SceneListChanged: () => quiet(loadScenes()),
      SceneNameChanged: () => quiet(loadScenes()),
      SceneItemCreated: reloadProgramSources,
      SceneItemRemoved: reloadProgramSources,
      StudioModeStateChanged: ({ studioModeEnabled }: { studioModeEnabled: boolean }) => {
        patch({ studioMode: studioModeEnabled });
        if (studioModeEnabled) quiet(loadScenes());
      },
      StreamStateChanged: ({ outputActive }: { outputActive: boolean }) =>
        setState((s) => ({
          ...s,
          streaming: outputActive,
          streamStartedAt: outputActive ? (s.streaming ? s.streamStartedAt : Date.now()) : undefined,
        })),
      RecordStateChanged: ({ outputActive }: { outputActive: boolean }) =>
        setState((s) => ({
          ...s,
          recording: outputActive,
          recordStartedAt: outputActive ? (s.recording ? s.recordStartedAt : Date.now()) : undefined,
        })),
      InputMuteStateChanged: ({ inputName, inputMuted }: { inputName: string; inputMuted: boolean }) =>
        setState((s) => ({
          ...s,
          audio: s.audio.map((a) => (a.name === inputName ? { ...a, muted: inputMuted } : a)),
        })),
      InputCreated: () => quiet(loadAudio()),
      InputRemoved: () => quiet(loadAudio()),
      InputNameChanged: () => {
        quiet(loadAudio());
        reloadProgramSources();
      },
    } as const;

    for (const [ev, fn] of Object.entries(handlers)) obs.on(ev as never, fn as never);
    return () => {
      for (const [ev, fn] of Object.entries(handlers)) obs.off(ev as never, fn as never);
    };
  }, [obs, patch, doConnect, loadScenes, loadAudio, loadProgramSources]);

  // iOS suspends the page when the phone sleeps: reconnect as soon as it comes back.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && wantConnected.current && !obs.identified) {
        retryDelay.current = 1000;
        void doConnect();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [obs, doConnect]);

  const connect = useCallback(
    (pwd: string) => {
      localStorage.setItem(PASSWORD_KEY, pwd);
      password.current = pwd;
      wantConnected.current = true;
      retryDelay.current = 1000;
      void doConnect();
    },
    [doConnect],
  );

  const disconnect = useCallback(() => {
    wantConnected.current = false;
    window.clearTimeout(retryTimer.current);
    localStorage.removeItem(PASSWORD_KEY);
    void obs.disconnect();
    setState(initialState);
  }, [obs]);

  // Errors from actions are surfaced but don't drop the connection.
  const run = useCallback(
    async (fn: () => Promise<unknown>) => {
      try {
        await fn();
      } catch (e) {
        patch({ error: (e as Error).message });
      }
    },
    [patch],
  );

  const actions = {
    selectScene: (sceneName: string) =>
      run(() =>
        state.studioMode
          ? obs.call('SetCurrentPreviewScene', { sceneName })
          : obs.call('SetCurrentProgramScene', { sceneName }),
      ),
    transition: () => run(() => obs.call('TriggerStudioModeTransition')),
    setStudioMode: (enabled: boolean) => run(() => obs.call('SetStudioModeEnabled', { studioModeEnabled: enabled })),
    toggleStream: () => run(() => obs.call('ToggleStream')),
    toggleRecord: () => run(() => obs.call('ToggleRecord')),
    toggleMute: (inputName: string) => run(() => obs.call('ToggleInputMute', { inputName })),
  };

  // Same rule as the OBS mixer: global devices + audio sources of the scene on air.
  const visibleAudio = useMemo(() => {
    const inScene = new Set(state.programSources);
    return state.audio.filter((a) => a.global || inScene.has(a.name));
  }, [state.audio, state.programSources]);

  return { state, visibleAudio, connect, disconnect, actions };
}
