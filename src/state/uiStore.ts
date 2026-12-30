/** Ephemeral UI state: active modal, toast notifications, update banner, and title-bar menu. */
import { create } from "zustand";
import type { Rect } from "@/shared/lib/model";
import type { Modal } from "./modal";

export type { Modal };

/** Action button displayed inside a notification toast. */
export interface ToastAction {
  label: string;
  onTap: () => void;
  primary?: boolean;
}

export interface UiStoreState {
  modal: Modal | null;
  prefsSection: string | null;
  availableUpdate: string | null;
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
  showToast: (msg: string | null, opts?: { duration?: number; actions?: ToastAction[] }) => void;

  setTitleMenuOpen: (v: string | null) => void;
  setTitleMenuPanel: (panel: Rect | null) => void;
  closeTitleMenu: () => void;

  dispose: () => void;
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

/** Title-bar menu anchor rectangles measured from DOM refs (never triggers re-renders). */
export const titleMenuAnchors: Record<string, Rect> = {};

export const useUiStore = create<UiStoreState>()((set, get) => ({
  modal: null,
  prefsSection: null,
  availableUpdate: null,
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

  showToast: (msg, { duration, actions = [] } = {}) => {
    clearTimeout(toastTimer);
    set({ toast: msg, toastActions: msg === null ? [] : [...actions] });
    if (msg !== null) {
      toastTimer = setTimeout(() => set({ toast: null, toastActions: [] }), duration ?? (actions.length ? 6000 : 3000));
    }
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
    clearTimeout(toastTimer);
  },
}));
