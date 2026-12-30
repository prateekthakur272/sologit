import { Clickable } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import { Ic, Ico } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import styles from "./ConflictFileTabs.module.css";

/** One chip per conflicted file. */
export function ConflictFileTabs({ files, selected, onSelect }: { files: string[]; selected?: string; onSelect: (path: string) => void }) {
  return (
    <div className={cx("row shrink0", styles.strip)}>
      {files.map((path) => {
        const active = selected === path;
        return (
          <Clickable key={path} onClick={() => onSelect(path)} pointer radius={5} className="shrink0">
            <div className={cx("row", styles.chip, active && styles.active)}>
              <Ico icon={Ic.warning} tint="var(--err)" size={12} />
              <T text={path.split("/").pop()!} size={11.5} mono color={active ? "var(--err)" : "var(--text)"} softWrap={false} />
            </div>
          </Clickable>
        );
      })}
    </div>
  );
}
