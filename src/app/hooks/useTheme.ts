import { useSyncExternalStore } from "react";
import { isDarkTheme } from "@/shared/lib/model";
import { useAppStore } from "@/state/appStore";

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

const subscribeSystem = (onChange: () => void) => {
  const query = systemDark();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Applies the theme and interface size to the document, following the OS when asked to. */
export function useTheme() {
  const theme = useAppStore((s) => s.settings.theme);
  const fontSize = useAppStore((s) => s.settings.fontSize);
  const osDark = useSyncExternalStore(subscribeSystem, () => systemDark().matches);
  document.documentElement.dataset.theme = isDarkTheme(theme, osDark) ? "dark" : "light";
  document.documentElement.style.setProperty("--ts", String(fontSize / 13));
}
