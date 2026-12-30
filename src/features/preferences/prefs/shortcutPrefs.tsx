import { T } from "@/shared/components/text";
import type { Pref } from "../sections";
import { cx } from "@/shared/lib/css";
import styles from "./shortcutPrefs.module.css";

const SHORTCUTS = [
  ["Command palette", "⌘K"],
  ["Open repository", "⌘O"],
  ["Close repository", "⌘W"],
  ["Show / hide sidebar", "⌘B"],
  ["Zoom in / out / reset", "⌘+  ⌘−  ⌘0"],
  ["Preferences", "⌘,"],
];

export const shortcutPrefs: Pref[] = SHORTCUTS.map(([what, keys]) => ({
  section: "Shortcuts",
  title: what,
  control: (
    <div className={cx("shrink0", styles.keys)}>
      <T text={keys} mono size={12} softWrap={false} />
    </div>
  ),
}));
