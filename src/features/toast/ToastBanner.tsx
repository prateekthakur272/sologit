import { Btn, IconBtn } from "@/shared/components/buttons";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import type { ToastAction } from "@/state/appState";

export function ToastBanner({ message, actions, onDismiss }: { message: string; actions: ToastAction[]; onDismiss: () => void }) {
  const lower = message.toLowerCase();
  const has = (...words: string[]) => words.some((w) => lower.includes(w));
  const isErr = has("fail", "error", "couldn't", "not found");
  const isWarn = !isErr && has("warning", "conflict");
  const isOk =
    !isErr && !isWarn &&
    has("committed", "pushed", "pulled", "published", "applied", "popped", "dropped", "deleted", "copied", "saved", "detected", "switched", "undid", "resolved", "up to date", "initialized", "cloned", "stashed", "moved head");
  const [accent, icon]: [string, IconData] = isErr
    ? ["var(--err)", Ic.error]
    : isWarn
      ? ["var(--warn)", Ic.warning]
      : isOk
        ? ["var(--ok)", Ic.checkCircle]
        : ["var(--accent)", Ic.info];
  return (
    <div
      role="status"
      style={{ position: "absolute", right: 14, bottom: 32, zIndex: 50, minWidth: 300, maxWidth: 420, display: "flex", overflow: "hidden", borderRadius: 4, background: "var(--panel)", border: "1px solid var(--border)", boxShadow: "var(--toast-shadow)", animation: "toast-in 160ms cubic-bezier(0.33,1,0.68,1)" }}
    >
      <div className="shrink0" style={{ width: 3, background: accent }} />
      <div className="col grow">
        <div className="row" style={{ gap: 8, padding: "9px 6px 9px 10px", alignItems: "flex-start" }}>
          <div style={{ paddingTop: 1 }}>
            <Ico icon={icon} size={15} tint={accent} />
          </div>
          <div className="grow t clamp" style={{ fontSize: ts(12), lineHeight: 1.35, WebkitLineClamp: 4, letterSpacing: 0.25 }}>
            {message}
          </div>
          <IconBtn icon={Ic.close} size={13} onClick={onDismiss} />
        </div>
        {actions.length > 0 && (
          <div className="row" style={{ flexWrap: "wrap", justifyContent: "flex-end", gap: 6, padding: "6px 10px 8px", borderTop: `1px solid ${alpha("var(--border)", 0.6)}` }}>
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
