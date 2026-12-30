import { copyWithToast } from "@/features/actions/clipboard";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { ModalBox } from "@/shared/components/layout";
import { Spacer } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { Platform } from "@/shared/lib/platform";
import { Ic } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { gitInstallGuide } from "./installGuide";
import { cx } from "@/shared/lib/css";
import styles from "./InstallGitDialog.module.css";

export function InstallGitDialog() {
  const state = useAppState();
  const repo = useRepo();
  const recheck = async () => {
    await repo.init();
    if (repo.missingGit) state.showToast("Git is still not found on PATH");
    else {
      state.closeModal();
      state.showToast("Git detected");
    }
  };
  const { command: cmd, url, osName } = gitInstallGuide();
  return (
    <ModalBox
      title="Git Not Found"
      onClose={() => state.closeModal()}
      width={480}
      actions={
        <>
          <Btn label="Later" onClick={() => state.closeModal()} />
          <Btn label="Download Git" icon={Ic.open} onClick={() => void Platform.openUrl(url)} />
          <Btn label="Check Again" primary onClick={() => void recheck()} />
        </>
      }
    >
      <T
        text={`SoloGit uses the system git CLI for commits, staging, branches, and remotes. Install Git for ${osName} using the command below or the download page.`}
        color="var(--muted)"
        size={12.5}
      />
      <Spacer height={4} />
      <div className={cx("row", styles.command)}>
        <div className="grow">
          <T text={cmd} mono size={12} />
        </div>
        <IconBtn icon={Ic.copy} size={14} onClick={() => copyWithToast(state, cmd, "Copied install command")} />
      </div>
    </ModalBox>
  );
}
