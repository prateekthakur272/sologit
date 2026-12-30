import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import styles from "./StepIndicator.module.css";

export function StepIndicator({ step, total }: { step: number; total: number }) {
  return (
    <div className={cx("row shrink0", styles.dots)}>
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}

          className={cx("shrink0", styles.dot, i === step && styles.current, i < step && styles.done)}
        />
      ))}
      <div className="grow" />
      <T text={`Step ${step + 1} of ${total}`} size={11} color="var(--muted)" mono softWrap={false} />
    </div>
  );
}
