import type { ConflictFileDto } from "@/ipc/git";
import { Btn } from "@/shared/components/buttons";
import { Divider } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { SidePane } from "./SidePane";
import { cx } from "@/shared/lib/css";
import styles from "./ConflictBlockCard.module.css";

/** The 3-way view of one conflict block, with its resolution buttons. */
export function ConflictBlockCard({
  block: b,
  enabled,
  onResolve,
}: {
  block: ConflictFileDto["blocks"][number];
  enabled: boolean;
  onResolve: (choice: string) => void;
}) {
  return (
    <div className={cx("shrink0", styles.card)}>
      <div className={cx("row", styles.header)}>
        <T text={`Conflict #${b.index + 1} (L${b.startLine}–L${b.endLine})`} size={11.5} weight={600} mono />
        <div className={cx("row", styles.choices)}>
          <Btn label="Accept Ours" enabled={enabled} onClick={() => onResolve("ours")} />
          <Btn label="Accept Theirs" enabled={enabled} onClick={() => onResolve("theirs")} />
          <Btn label="Keep Both" primary enabled={enabled} onClick={() => onResolve("both_ours_first")} />
        </div>
      </div>
      <div className={cx("row", styles.sides)}>
        <SidePane label={`OURS (${b.oursLabel})`} text={b.ours} background="var(--diff-add)" labelColor="var(--ok)" />
        {b.base !== null && (
          <>
            <Divider vertical length={80} />
            <SidePane label="BASE" text={b.base} background="var(--field)" labelColor="var(--muted)" />
          </>
        )}
        <Divider vertical length={80} />
        <SidePane label={`THEIRS (${b.theirsLabel})`} text={b.theirs} background="var(--diff-del)" labelColor="var(--err)" />
      </div>
    </div>
  );
}
