import { useSyncExternalStore } from "react";

/**
 * Whether Tally's server can be reached, judged by what requests actually
 * did (lib/api.ts reports each outcome) rather than by the phone's radio
 * state: a phone on wifi with no internet is just as offline. It also needs
 * no native module, so it works on builds already installed.
 */
interface State {
  offline: boolean;
  /** Bumped when a change couldn't be saved for lack of a connection, so the pill can say so. */
  unsavedCount: number;
}

let state: State = { offline: false, unsavedCount: 0 };
let lastReachedAt = 0;
const listeners = new Set<() => void>();
const reconnectListeners = new Set<() => void>();

function set(next: State) {
  state = next;
  listeners.forEach((l) => l());
}

/** Any HTTP response at all, an error status included, means the server was reached. */
export function reportReached(): void {
  lastReachedAt = Date.now();
  if (!state.offline) return;
  set({ ...state, offline: false });
  reconnectListeners.forEach((l) => l());
}

/** `startedAt`: when the failed request began. One that started before another got through is old news. */
export function reportUnreachable(startedAt: number): void {
  if (state.offline || lastReachedAt > startedAt) return;
  set({ ...state, offline: true });
}

export function reportUnsavedChange(): void {
  set({ ...state, unsavedCount: state.unsavedCount + 1 });
}

export function isOffline(): boolean {
  return state.offline;
}

export function onReconnect(listener: () => void): () => void {
  reconnectListeners.add(listener);
  return () => {
    reconnectListeners.delete(listener);
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useConnectivity(): State {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
