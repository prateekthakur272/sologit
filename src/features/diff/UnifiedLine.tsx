import type { DiffLineDto } from "@/ipc/git";
import { code, LineNumber, lineTint } from "./lineStyles";
import { cx } from "@/shared/lib/css";
import styles from "./UnifiedLine.module.css";

export function UnifiedLine({ line: l, numbers, className }: { line: DiffLineDto; numbers: boolean; className?: string }) {
  const prefix = l.kind === "added" ? "+" : l.kind === "deleted" ? "-" : " ";
  return (
    <div className={cx("row", className, styles.line, lineTint(l.kind))}>
      {numbers && <LineNumber value={l.oldLine} width={38} gap={6} />}
      {numbers && <LineNumber value={l.newLine} width={38} gap={8} />}
      <span className={cx("shrink0", code, styles.prefix, l.kind === "added" && styles.added, l.kind === "deleted" && styles.deleted)}>
        {prefix}
      </span>
      <span className={cx("grow", code, styles.content)}>{l.content}</span>
    </div>
  );
}
