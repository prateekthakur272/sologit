import { Segmented } from "@/shared/components/segmented";
import { THEME_MODES } from "@/shared/lib/model";
import type { AppState } from "@/state/appState";
import type { Pref } from "../sections";
import { ZoomControl } from "../ZoomControl";

export function appearancePrefs(state: AppState): Pref[] {
  const s = state.settings;
  const systemDark = document.documentElement.dataset.theme !== "light";
  return [
    {
      section: "Appearance",
      title: "Theme",
      control: (
        <Segmented
          options={THEME_MODES.map((m) => m.label)}
          selected={THEME_MODES.find((m) => m.id === s.theme)!.label}
          onSelect={(l) => state.updateSettings({ theme: THEME_MODES.find((m) => m.label === l)!.id })}
        />
      ),
      desc:
        s.theme === "system"
          ? `Follows your operating system's light / dark setting (currently ${systemDark ? "dark" : "light"}).`
          : "Light or dark interface, or follow the operating system.",
    },
    {
      section: "Appearance",
      title: "Interface size",
      control: <ZoomControl state={state} />,
      desc: "Scales text and controls (also ⌘+ and ⌘−).",
    },
    {
      section: "Appearance",
      title: "Diff layout",
      control: (
        <Segmented
          options={["Side by side", "Unified"]}
          selected={s.diffSideBySide ? "Side by side" : "Unified"}
          onSelect={(v) => state.updateSettings({ diffSideBySide: v === "Side by side" })}
        />
      ),
      desc: "Display file diffs in two columns or inline.",
    },
  ];
}
