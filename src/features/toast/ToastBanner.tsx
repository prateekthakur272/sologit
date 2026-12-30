import { Btn, IconBtn } from "@/shared/components/buttons";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import type { ToastAction } from "@/state/appState";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./ToastBanner.module.css";

export function ToastBanner({ message, actions, onDismiss }: { message: string; actions: ToastAction[]; onDismiss: () => void }) {
  const lower = message.toLowerCase();
  const has = (...words: string[]) => words.some((w) => lower.includes(w));
  const isErr = has("fail", "error", "couldn't", "not found");
  const isWarn = !isErr && has("warning", "conflict");
  const isOk =
    !isErr &&
    !isWarn &&
    has(
      "committed",
      "pushed",
      "pulled",
      "published",
      "applied",
      "popped",
      "dropped",
      "deleted",
      "copied",
      "saved",
      "detected",
      "switched",
      "undid",
      "resolved",
      "up to date",
      "initialized",
      "cloned",
      "stashed",
      "moved head",
    );
  const [accent, icon]: [string, IconData] = isErr
    ? ["var(--err)", Ic.error]
    : isWarn
      ? ["var(--warn)", Ic.warning]
      : isOk
        ? ["var(--ok)", Ic.checkCircle]
        : ["var(--accent)", Ic.info];
  return (
    <div role="status" className={styles.toast}>
      <div className={cx("shrink0", styles.accent)} style={cssVars({ "--toast-accent": accent })} />
      <div className="col grow">
        <div className={cx("row", styles.header)}>
          <div className={styles.icon}>
            <Ico icon={icon} size={15} tint={accent} />
          </div>
          <div className={cx("grow t clamp", styles.message)}>{message}</div>
          <IconBtn icon={Ic.close} size={13} onClick={onDismiss} />
        </div>
        {actions.length > 0 && (
          <div className={cx("row", styles.actions)}>
            {actions.map((a) => (
              <Btn
                key={a.label}
                label={a.label}
                primary={a.primary}
                onClick={() => {
                  onDismiss();
                  a.onTap();
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
