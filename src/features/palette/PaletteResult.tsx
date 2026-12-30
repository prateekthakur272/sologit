import { Clickable } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import type { Command } from "./commands";
import { cx } from "@/shared/lib/css";
import styles from "./PaletteResult.module.css";

export function PaletteResult({ command: c, active }: { command: Command; active: boolean }) {
  return (
    <Clickable onClick={c.run}>
      <div className={cx("row", styles.row, active && styles.active)}>
        <div className={cx("shrink0", styles.badge)}>
          <T text={c.badge} color={c.badgeColor} size={11} weight={700} softWrap={false} />
        </div>
        {/* Two flexible children: each may take at most half of the free width. */}
        <div className={cx(styles.title, !!c.sub && styles.shared)}>
          <T text={c.title} maxLines={1} ellipsis />
        </div>
        {c.sub && (
          <div className={styles.sub}>
            <T text={c.sub} color="var(--muted)" size={12} maxLines={1} ellipsis />
          </div>
        )}
      </div>
    </Clickable>
  );
}
