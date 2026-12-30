import { useAppStore } from "@/state/appStore";
import type { Pref } from "../sections";
import { Toggle } from "../Toggle";

export function useGeneralPrefs(): Pref[] {
  const autoFetch = useAppStore((s) => s.settings.autoFetch);
  const showLineNumbers = useAppStore((s) => s.settings.showLineNumbers);
  const updateSettings = useAppStore((s) => s.updateSettings);
  return [
    {
      section: "General",
      title: "Auto-fetch in background",
      control: <Toggle on={autoFetch} onChange={(v) => updateSettings({ autoFetch: v })} />,
      desc: "Periodically fetch updates from remotes when a repository is active.",
    },
    {
      section: "General",
      title: "Show line numbers in diff",
      control: <Toggle on={showLineNumbers} onChange={(v) => updateSettings({ showLineNumbers: v })} />,
      desc: "Display old and new line numbers alongside diff hunks.",
    },
  ];
}
