/** Ephemeral UI state: active modal, toast notifications, update banner, and title-bar menu. */
import { create } from "zustand";
import type { Rect } from "@/shared/lib/model";
import type { Modal } from "./modal";

export type { Modal };

export type ToastTone = "info" | "success" | "warning" | "error";

/** Action button displayed inside a notification toast. */
export interface ToastAction {
  label: string;
  onTap: () => void;
  primary?: boolean;
}

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
  duration: number;
  actions: ToastAction[];
}

export interface ShowToastOptions {
  duration?: number;
  actions?: ToastAction[];
  tone?: ToastTone;
}

const MAX_TOASTS = 3;

const has = (lower: string, words: readonly string[]) => words.some((w) => lower.includes(w));

/** Infers a toast tone when a caller does not specify one explicitly. */
export function inferToastTone(message: string): ToastTone {
  const lower = message.toLowerCase();
  if (has(lower, ["fail", "error", "couldn't", "not found", "invalid", "unable to"])) return "error";
  if (has(lower, ["warning", "conflict", "drifted", "paused", "still not"])) return "warning";
  if (
    has(lower, [
      "committed",
      "fetched",
      "pushed",
      "pulled",
      "published",
      "applied",
      "rebased",
      "merged",
      "popped",
      "dropped",
      "deleted",
      "removed",
      "copied",
      "saved",
      "added",
      "updated",
      "detected",
      "switched",
      "undid",
      "resolved",
      "up to date",
      "initialized",
      "cloned",
      "stashed",
      "cherry-picked",
      "reverted",
      "optimized",
      "cleared",
      "reset to defaults",
      "moved head",
    ])
  ) {
    return "success";
  }
  return "info";
}

export interface UiStoreState {
  modal: Modal | null;
  prefsSection: string | null;
  availableUpdate: string | null;
  toasts: ToastItem[];
  toast: string | null;
  toastActions: ToastAction[];
  titleMenuOpen: string | null;
  titleMenuPanel: Rect | null;

  setModal: (v: Modal | null) => void;
  confirm: (options: Omit<Extract<Modal, { kind: "confirm" }>, "kind">) => void;
  prompt: (options: Omit<Extract<Modal, { kind: "prompt" }>, "kind" | "initial"> & { initial?: string }) => void;
  closeModal: () => void;
  openPreferences: (section?: string | null) => void;
  clearPrefsSection: () => void;
  togglePalette: () => void;

  setAvailableUpdate: (v: string | null) => void;
  showToast: (msg: string | null, opts?: ShowToastOptions) => void;
  dismissToast: (id: number) => void;
  pauseToast: (id: number) => void;
  resumeToast: (id: number) => void;

  setTitleMenuOpen: (v: string | null) => void;
  setTitleMenuPanel: (panel: Rect | null) => void;
  closeTitleMenu: () => void;

  dispose: () => void;
}

interface TimerEntry {
  timer?: ReturnType<typeof setTimeout>;
  startedAt: number;
  remaining: number;
  paused: boolean;
}

let toastSeq = 0;
const toastTimers = new Map<number, TimerEntry>();

function clearToastTimer(id: number) {
  const entry = toastTimers.get(id);
  if (entry?.timer !== undefined) clearTimeout(entry.timer);
  toastTimers.delete(id);
}

function clearAllToastTimers() {
  for (const entry of toastTimers.values()) {
    if (entry.timer !== undefined) clearTimeout(entry.timer);
  }
  toastTimers.clear();
}

function startToastTimer(id: number, duration: number) {
  clearToastTimer(id);
  if (duration <= 0) return;
  const entry: TimerEntry = {
    startedAt: Date.now(),
    remaining: duration,
    paused: false,
    timer: setTimeout(() => useUiStore.getState().dismissToast(id), duration),
  };
  toastTimers.set(id, entry);
}

function syncLegacyToast(toasts: ToastItem[]) {
  const latest = toasts[toasts.length - 1];
  return {
    toasts,
    toast: latest?.message ?? null,
    toastActions: latest?.actions ?? [],
  };
}

/** Title-bar menu anchor rectangles measured from DOM refs (never triggers re-renders). */
export const titleMenuAnchors: Record<string, Rect> = {};

export const useUiStore = create<UiStoreState>()((set, get) => ({
  modal: null,
  prefsSection: null,
  availableUpdate: null,
  toasts: [],
  toast: null,
  toastActions: [],
  titleMenuOpen: null,
  titleMenuPanel: null,

  setModal: (v) => {
    const cur = get().modal;
    // Dialogs without a payload are the same dialog when their kind matches.
    const same = cur === v || (v && cur && v.kind === cur.kind && Object.keys(v).length === 1);
    if (same) return;
    set({ modal: v });
  },

  confirm: (options) => get().setModal({ kind: "confirm", ...options }),
  prompt: ({ initial = "", ...options }) => get().setModal({ kind: "prompt", initial, ...options }),
  closeModal: () => get().setModal(null),

  openPreferences: (section = null) => {
    if (section !== null) set({ prefsSection: section });
    get().setModal({ kind: "settings" });
  },

  clearPrefsSection: () => {
    if (get().prefsSection !== null) set({ prefsSection: null });
  },

  togglePalette: () => {
    get().setModal(get().modal?.kind === "palette" ? null : { kind: "palette" });
  },

  setAvailableUpdate: (v) => {
    if (get().availableUpdate === v) return;
    set({ availableUpdate: v });
  },

  showToast: (msg, { duration, actions = [], tone } = {}) => {
    if (msg === null) {
      clearAllToastTimers();
      set(syncLegacyToast([]));
      return;
    }
    const resolvedTone = tone ?? inferToastTone(msg);
    const defaultDuration = actions.length > 0 ? 6000 : resolvedTone === "error" ? 5000 : 3200;
    const ms = duration ?? defaultDuration;
    const current = get().toasts;
    const duplicate = current.find((t) => t.message === msg && t.tone === resolvedTone);

    if (duplicate) {
      const updated: ToastItem = { ...duplicate, duration: ms, actions: [...actions] };
      const next = [...current.filter((t) => t.id !== duplicate.id), updated];
      set(syncLegacyToast(next));
      startToastTimer(updated.id, ms);
      return;
    }

    const item: ToastItem = {
      id: ++toastSeq,
      message: msg,
      tone: resolvedTone,
      duration: ms,
      actions: [...actions],
    };
    const next = [...current, item];
    while (next.length > MAX_TOASTS) {
      const evicted = next.shift();
      if (evicted) clearToastTimer(evicted.id);
    }
    set(syncLegacyToast(next));
    startToastTimer(item.id, ms);
  },

  dismissToast: (id) => {
    clearToastTimer(id);
    const current = get().toasts;
    const next = current.filter((t) => t.id !== id);
    if (next.length === current.length) return;
    set(syncLegacyToast(next));
  },

  pauseToast: (id) => {
    const entry = toastTimers.get(id);
    if (!entry || entry.paused) return;
    if (entry.timer !== undefined) clearTimeout(entry.timer);
    entry.timer = undefined;
    entry.remaining = Math.max(0, entry.remaining - (Date.now() - entry.startedAt));
    entry.paused = true;
  },

  resumeToast: (id) => {
    const entry = toastTimers.get(id);
    if (!entry || !entry.paused) return;
    entry.paused = false;
    entry.startedAt = Date.now();
    entry.timer = setTimeout(() => useUiStore.getState().dismissToast(id), Math.max(400, entry.remaining));
  },

  setTitleMenuOpen: (v) => {
    if (get().titleMenuOpen === v) return;
    set(v === null ? { titleMenuOpen: null, titleMenuPanel: null } : { titleMenuOpen: v });
  },

  setTitleMenuPanel: (panel) => {
    set({ titleMenuPanel: panel });
  },

  closeTitleMenu: () => {
    if (get().titleMenuOpen === null) return;
    set({ titleMenuOpen: null, titleMenuPanel: null });
  },

  dispose: () => {
    clearAllToastTimers();
  },
}));
