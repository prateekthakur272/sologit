import type { ReactNode } from "react";
import { DeveloperDialog } from "@/features/developer/DeveloperDialog";
import {
  AboutDialog,
  ConfirmDialog,
  InstallGitDialog,
  LargeFilesDialog,
  PromptDialog,
  UpdateAvailableDialog,
} from "@/features/dialogs/Dialogs";
import { OnboardingDialog } from "@/features/onboarding/OnboardingDialog";
import { Palette } from "@/features/palette/Palette";
import { PreferencesDialog } from "@/features/preferences/Preferences";
import { TITLE_BAR_HEIGHT } from "@/features/titlebar/TitleBar";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

const modalIds = new WeakMap<object, number>();
let nextModalId = 0;

export function Modals({ state, repo }: { state: AppState; repo: RepoController }) {
  const m = state.modal;
  if (!m) return null;
  if (!modalIds.has(m)) modalIds.set(m, ++nextModalId);
  const dialog = (): ReactNode => {
    switch (m.kind) {
      case "prompt": return <PromptDialog state={state} m={m} />;
      case "confirm": return <ConfirmDialog state={state} m={m} />;
      case "settings": return <PreferencesDialog state={state} />;
      case "about": return <AboutDialog state={state} />;
      case "developer": return <DeveloperDialog state={state} />;
      case "palette": return <Palette state={state} repo={repo} />;
      case "updateAvailable": return <UpdateAvailableDialog state={state} version={m.version} />;
      case "installGit":
        return <InstallGitDialog state={state} onRecheckGit={async () => (await repo.init(), !repo.missingGit)} />;
      case "onboarding": return <OnboardingDialog state={state} repo={repo} />;
      case "largeFiles": return <LargeFilesDialog state={state} repo={repo} />;
    }
  };
  return (
    <div key={modalIds.get(m)} style={{ position: "absolute", left: 0, right: 0, top: TITLE_BAR_HEIGHT, bottom: 0, zIndex: 20 }}>
      {dialog()}
    </div>
  );
}
