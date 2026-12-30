import { Segmented } from "@/shared/components/segmented";
import { THEME_MODES } from "@/shared/lib/model";
import { useAppStore } from "@/state/appStore";
import type { Pref } from "../sections";
import { ZoomControl } from "../ZoomControl";

export function useAppearancePrefs(): Pref[] {
  const theme = useAppStore((s) => s.settings.theme);
  const diffSideBySide = useAppStore((s) => s.settings.diffSideBySide);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const systemDark = document.documentElement.dataset.theme !== "light";
  return [
    {
      section: "Appearance",
      title: "Theme",
      control: (
        <Segmented
          options={THEME_MODES.map((m) => m.label)}
          selected={THEME_MODES.find((m) => m.id === theme)!.label}
          onSelect={(l) => updateSettings({ theme: THEME_MODES.find((m) => m.label === l)!.id })}
        />
      ),
      desc:
        theme === "system"
          ? `Follows your operating system's light / dark setting (currently ${systemDark ? "dark" : "light"}).`
          : "Light or dark interface, or follow the operating system.",
    },
    {
      section: "Appearance",
      title: "Interface size",
      control: <ZoomControl />,
      desc: "Scales text and controls (also ⌘+ and ⌘−).",
    },
    {
      section: "Appearance",
      title: "Diff layout",
      control: (
        <Segmented
          options={["Side by side", "Unified"]}
          selected={diffSideBySide ? "Side by side" : "Unified"}
          onSelect={(v) => updateSettings({ diffSideBySide: v === "Side by side" })}
        />
      ),
      desc: "Display file diffs in two columns or inline.",
    },
  ];
}
