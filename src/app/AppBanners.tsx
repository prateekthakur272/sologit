/** Problems that affect the whole app, shown above the workspace. */
import { Btn, IconBtn } from "@/shared/components/buttons";
import { Banner } from "@/shared/components/surfaces";
import { Ic } from "@/shared/theme/icons";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";

export function AppBanners() {
  const setModal = useUiStore((s) => s.setModal);
  const missingGit = useRepoStore((s) => s.missingGit);
  const error = useRepoStore((s) => s.error);
  const clearError = useRepoStore((s) => s.clearError);
  const refresh = useRepoStore((s) => s.refresh);
  const dismissError = () => {
    clearError();
    void refresh();
  };
  return (
    <>
      {missingGit && (
        <Banner
          tone="warn"
          icon={Ic.warning}
          text="Git executable was not found on PATH. Install Git to enable mutations and status."
          action={<Btn label="Install Git…" onClick={() => setModal({ kind: "installGit" })} />}
        />
      )}
      {error !== null && (
        <Banner
          tone="err"
          icon={Ic.error}
          text={error}
          maxLines={2}
          action={<IconBtn icon={Ic.close} size={14} onClick={dismissError} />}
        />
      )}
    </>
  );
}
