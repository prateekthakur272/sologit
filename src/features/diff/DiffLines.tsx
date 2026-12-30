import { memo } from "react";
import type { DiffResultDto } from "@/ipc/git";
import { Divider } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { flattenSideBySide, flattenUnified } from "./diffRows";
import { SideCell } from "./SideCell";
import { UnifiedLine } from "./UnifiedLine";
import { cx } from "@/shared/lib/css";
import styles from "./DiffLines.module.css";

/** Memoised: the root re-renders on every change, and a diff can be thousands of lines. */
export const DiffLines = memo(function DiffLines({
  diff,
  sideBySide,
  showLineNumbers,
}: {
  diff: DiffResultDto;
  sideBySide: boolean;
  showLineNumbers: boolean;
}) {
  const rows = sideBySide ? flattenSideBySide(diff) : flattenUnified(diff);
  return (
    <div className={cx("scroll fill selectable", styles.lines)}>
      {rows.map((r, i) =>
        r.header !== null ? (
          <div key={i} className={styles.hunk}>
            <T text={r.header} mono size={11.5} color="var(--syntax-key)" />
          </div>
        ) : sideBySide ? (
          <div key={i} className={cx("row", styles.lazyPair)}>
            <SideCell line={r.left} isLeft numbers={showLineNumbers} />
            <Divider vertical length={22} />
            <SideCell line={r.right} isLeft={false} numbers={showLineNumbers} />
          </div>
        ) : (
          <UnifiedLine key={i} line={r.left!} numbers={showLineNumbers} className={styles.lazyLine} />
        ),
      )}
    </div>
  );
});
