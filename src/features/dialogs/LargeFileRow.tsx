import type { LargeFileEntryDto } from "@/ipc/git";
import { Btn } from "@/shared/components/buttons";
import { formatBytes } from "@/shared/lib/format";
import { cx } from "@/shared/lib/css";
import styles from "./LargeFileRow.module.css";

export function LargeFileRow({ entry: e, onPurge }: { entry: LargeFileEntryDto; onPurge: () => void }) {
  return (
    <div className={cx("row", styles.row)}>
      <span className={cx("shrink0", styles.size, e.sizeBytes >= 1024 * 1024 && styles.huge)}>{formatBytes(e.sizeBytes)}</span>
      <span className={cx("grow", styles.path)}>{e.path}</span>
      <Btn label="Purge…" onClick={onPurge} />
    </div>
  );
}
