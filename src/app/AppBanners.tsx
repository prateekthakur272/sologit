/** Problems that affect the whole app, shown above the workspace. */
import { Btn, IconBtn } from "@/shared/components/buttons";
import { Banner } from "@/shared/components/surfaces";
import { Ic } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";

export function AppBanners() {
  const state = useAppState();
  const repo = useRepo();
  const dismissError = () => {
    repo.error = null;
    repo.notify();
    void repo.refresh();
  };
  return (
    <>
      {repo.missingGit && (
        <Banner
          tone="warn"
          icon={Ic.warning}
          text="Git executable was not found on PATH. Install Git to enable mutations and status."
          action={<Btn label="Install Git…" onClick={() => (state.modal = { kind: "installGit" })} />}
        />
      )}
      {repo.error !== null && (
        <Banner
          tone="err"
          icon={Ic.error}
          text={repo.error}
          maxLines={2}
          action={<IconBtn icon={Ic.close} size={14} onClick={dismissError} />}
        />
      )}
    </>
  );
}
