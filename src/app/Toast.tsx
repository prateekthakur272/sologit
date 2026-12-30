import { ToastBanner } from "@/features/toast/ToastBanner";
import { useUiStore } from "@/state/uiStore";

export function Toast() {
  const toast = useUiStore((s) => s.toast);
  const toastActions = useUiStore((s) => s.toastActions);
  const showToast = useUiStore((s) => s.showToast);
  if (toast === null) return null;
  return <ToastBanner key={toast} message={toast} actions={toastActions} onDismiss={() => showToast(null)} />;
}
