import type { Pref } from "../sections";
import styles from "./shortcutPrefs.module.css";

const SHORTCUTS: [string, string[]][] = [
  ["Command palette", ["⌘K"]],
  ["Open repository", ["⌘O"]],
  ["Close repository", ["⌘W"]],
  ["Refresh repository", ["⌘R"]],
  ["Show / hide sidebar", ["⌘B"]],
  ["Switch views", ["⌘1", "⌘2", "⌘3", "⌘4", "⌘5"]],
  ["Fetch / Pull / Push", ["⇧⌘F", "⇧⌘L", "⇧⌘P"]],
  ["New branch", ["⇧⌘N"]],
  ["Zoom in / out / reset", ["⌘+", "⌘−", "⌘0"]],
  ["Preferences", ["⌘,"]],
];

export const shortcutPrefs: Pref[] = SHORTCUTS.map(([what, keys]) => ({
  section: "Shortcuts",
  title: what,
  control: (
    <div className={styles.keys}>
      {keys.map((k) => (
        <kbd key={k} className={styles.cap}>
          {k}
        </kbd>
      ))}
    </div>
  ),
}));
