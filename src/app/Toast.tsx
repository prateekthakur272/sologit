import { ToastBanner } from "@/features/toast/ToastBanner";
import { useAppState } from "@/state/context";

export function Toast() {
  const state = useAppState();
  if (state.toast === null) return null;
  return <ToastBanner key={state.toast} message={state.toast} actions={state.toastActions} onDismiss={() => state.showToast(null)} />;
}
