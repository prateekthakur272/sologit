import type { DiffLineDto } from "@/ipc/git";
import { code, LineNumber, lineTint } from "./lineStyles";
import { cx } from "@/shared/lib/css";
import styles from "./SideCell.module.css";

/** One half of a side-by-side row; empty when that side has no line. */
export function SideCell({ line: l, isLeft, numbers }: { line: DiffLineDto | null; isLeft: boolean; numbers: boolean }) {
  if (!l) return <div className={cx("grow", styles.missing)} />;
  return (
    <div className={cx("row grow", styles.cell, lineTint(l.kind))}>
      {numbers && <LineNumber value={isLeft ? l.oldLine : l.newLine} width={34} gap={6} />}
      <span className={cx("grow", code, styles.content)}>{l.content}</span>
    </div>
  );
}
