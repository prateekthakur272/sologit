import type { AppState } from "@/state/appState";
import type { Pref } from "../sections";
import { Toggle } from "../Toggle";

export function generalPrefs(state: AppState): Pref[] {
  const s = state.settings;
  return [
    {
      section: "General",
      title: "Auto-fetch in background",
      control: <Toggle on={s.autoFetch} onChange={(autoFetch) => state.updateSettings({ autoFetch })} />,
      desc: "Periodically fetch updates from remotes when a repository is active.",
    },
    {
      section: "General",
      title: "Show line numbers in diff",
      control: <Toggle on={s.showLineNumbers} onChange={(showLineNumbers) => state.updateSettings({ showLineNumbers })} />,
      desc: "Display old and new line numbers alongside diff hunks.",
    },
  ];
}
