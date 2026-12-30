import { clip } from "@/shared/components/dropdown";
import { HoverRow } from "@/shared/components/surfaces";
import { Ic, Ico } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import styles from "./MergeRow.module.css";

export function MergeRow({ name, isRemote, onTap }: { name: string; isRemote: boolean; onTap: () => void }) {
  return (
    <HoverRow onClick={onTap} className={cx("row", styles.row)}>
      {(hov) => (
        <>
          <Ico icon={isRemote ? Ic.remote : Ic.branch} size={13} tint={isRemote ? "var(--muted)" : "var(--accent)"} />
          <span className={cx("grow", clip, styles.name, isRemote && styles.remote)}>{name}</span>
          {hov && <span className={styles.hint}>Merge</span>}
        </>
      )}
    </HoverRow>
  );
}
