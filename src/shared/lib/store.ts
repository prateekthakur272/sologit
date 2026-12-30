import { useSyncExternalStore } from "react";

/** Minimal observable: mutate fields, then call `notify()`. */
export class Notifier {
  private listeners = new Set<() => void>();
  version = 0;

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };

  getVersion = () => this.version;

  notify() {
    this.version++;
    for (const fn of [...this.listeners]) fn();
  }
}

/** Re-renders the calling component whenever `n` notifies. */
export function useListen(n: Notifier): number {
  return useSyncExternalStore(n.subscribe, n.getVersion);
}
