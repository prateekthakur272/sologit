import { useSyncExternalStore } from "react";
import { isDarkTheme } from "@/shared/lib/model";
import type { AppState } from "@/state/appState";

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

const subscribeSystem = (onChange: () => void) => {
  const query = systemDark();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Applies the theme and interface size to the document, following the OS when asked to. */
export function useTheme(state: AppState) {
  const osDark = useSyncExternalStore(subscribeSystem, () => systemDark().matches);
  document.documentElement.dataset.theme = isDarkTheme(state.settings.theme, osDark) ? "dark" : "light";
  document.documentElement.style.setProperty("--ts", String(state.settings.fontSize / 13));
}
