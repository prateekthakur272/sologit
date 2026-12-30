import { Btn } from "@/shared/components/buttons";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import styles from "./ResetControl.module.css";

/** A reset button that asks "Are you sure?" in place. */
export function ResetControl({
  confirming,
  onConfirming,
  onReset,
}: {
  confirming: boolean;
  onConfirming: (v: boolean) => void;
  onReset: () => void;
}) {
  if (!confirming) return <Btn label="Reset…" onClick={() => onConfirming(true)} />;
  return (
    <div className={cx("row shrink0", styles.confirm)}>
      <T text="Are you sure?" color="var(--err)" size={12} softWrap={false} />
      <Btn label="Cancel" onClick={() => onConfirming(false)} />
      <Btn label="Reset" danger onClick={onReset} />
    </div>
  );
}
