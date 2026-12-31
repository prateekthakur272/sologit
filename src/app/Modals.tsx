import type { ReactNode } from "react";
import { DeveloperDialog } from "@/features/developer/DeveloperDialog";
import { AboutDialog } from "@/features/dialogs/AboutDialog";
import { ConfirmDialog } from "@/features/dialogs/ConfirmDialog";
import { LargeFilesDialog } from "@/features/dialogs/LargeFilesDialog";
import { PromptDialog } from "@/features/dialogs/PromptDialog";
import { UpdateAvailableDialog } from "@/features/dialogs/UpdateAvailableDialog";
import { CloneGitHubDialog } from "@/features/github/CloneGitHubDialog";
import { CreatePrDialog } from "@/features/github/CreatePrDialog";
import { InstallGitDialog } from "@/features/git-setup/InstallGitDialog";
import { OnboardingDialog } from "@/features/onboarding/OnboardingDialog";
import { Palette } from "@/features/palette/Palette";
import { PreferencesDialog } from "@/features/preferences/PreferencesDialog";
import { TITLE_BAR_HEIGHT } from "@/features/titlebar/TitleBar";
import { cssVars } from "@/shared/lib/css";
import type { Modal } from "@/state/modal";
import { useUiStore } from "@/state/uiStore";
import styles from "./Modals.module.css";

const modalIds = new WeakMap<Modal, number>();
let nextModalId = 0;

/** Each new dialog gets its own key, so it starts with fresh local state. */
function idOf(modal: Modal): number {
  if (!modalIds.has(modal)) modalIds.set(modal, ++nextModalId);
  return modalIds.get(modal)!;
}

function dialogFor(modal: Modal): ReactNode {
  switch (modal.kind) {
    case "prompt":
      return <PromptDialog modal={modal} />;
    case "confirm":
      return <ConfirmDialog modal={modal} />;
    case "settings":
      return <PreferencesDialog />;
    case "about":
      return <AboutDialog />;
    case "developer":
      return <DeveloperDialog />;
    case "palette":
      return <Palette />;
    case "updateAvailable":
      return <UpdateAvailableDialog version={modal.version} />;
    case "installGit":
      return <InstallGitDialog />;
    case "onboarding":
      return <OnboardingDialog />;
    case "largeFiles":
      return <LargeFilesDialog />;
    case "cloneGitHub":
      return <CloneGitHubDialog />;
    case "createPr":
      return <CreatePrDialog />;
  }
}

/** The dialog currently open, drawn over everything below the title bar. */
export function Modals() {
  const modal = useUiStore((s) => s.modal);
  if (!modal) return null;
  return (
    <div key={idOf(modal)} className={styles.overlay} style={cssVars({ "--top": `${TITLE_BAR_HEIGHT}px` })}>
      {dialogFor(modal)}
    </div>
  );
}
