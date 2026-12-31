import { ToastBanner } from "@/features/toast/ToastBanner";
import styles from "@/features/toast/ToastBanner.module.css";
import { useUiStore } from "@/state/uiStore";

export function Toast() {
  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);
  const pauseToast = useUiStore((s) => s.pauseToast);
  const resumeToast = useUiStore((s) => s.resumeToast);
  if (toasts.length === 0) return null;
  return (
    <div className={styles.viewport}>
      {toasts.map((item) => (
        <ToastBanner
          key={item.id}
          message={item.message}
          tone={item.tone}
          actions={item.actions}
          onDismiss={() => dismissToast(item.id)}
          onPause={() => pauseToast(item.id)}
          onResume={() => resumeToast(item.id)}
        />
      ))}
    </div>
  );
}
