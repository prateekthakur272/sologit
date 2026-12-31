import { cx } from "@/shared/lib/css";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import type { ToastAction, ToastTone } from "@/state/uiStore";
import styles from "./ToastBanner.module.css";

const TONE_META: Record<ToastTone, { icon: IconData; color: string; role: "status" | "alert" }> = {
  success: { icon: Ic.checkCircle, color: "var(--toast-ok)", role: "status" },
  info: { icon: Ic.info, color: "var(--toast-info)", role: "status" },
  warning: { icon: Ic.warning, color: "var(--toast-warn)", role: "alert" },
  error: { icon: Ic.error, color: "var(--toast-err)", role: "alert" },
};

export function ToastBanner({
  message,
  tone,
  actions,
  onDismiss,
  onPause,
  onResume,
}: {
  message: string;
  tone: ToastTone;
  actions: ToastAction[];
  onDismiss: () => void;
  onPause?: () => void;
  onResume?: () => void;
}) {
  const { icon, color, role } = TONE_META[tone];
  const inlineAction = actions.length === 1;

  return (
    <div
      role={role}
      aria-live={role === "alert" ? "assertive" : "polite"}
      className={cx("col", styles.toast)}
      onMouseEnter={onPause}
      onMouseLeave={onResume}
      onFocus={onPause}
      onBlur={onResume}
    >
      <div className={cx("row", styles.main)}>
        <div className={styles.icon}>
          <Ico icon={icon} size={16} tint={color} />
        </div>
        <div className={cx("grow t clamp", styles.message)}>{message}</div>
        {inlineAction && (
          <button
            type="button"
            className={styles.actionBtn}
            onClick={() => {
              onDismiss();
              actions[0].onTap();
            }}
          >
            {actions[0].label}
          </button>
        )}
        <button type="button" className={styles.closeBtn} aria-label="Dismiss notification" onClick={onDismiss}>
          <Ico icon={Ic.close} size={14} tint="var(--toast-muted)" />
        </button>
      </div>
      {actions.length > 1 && (
        <div className={cx("row", styles.actions)}>
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              className={cx(styles.actionBtn, a.primary && styles.actionPrimary)}
              onClick={() => {
                onDismiss();
                a.onTap();
              }}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
