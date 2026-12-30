import { initRepository, openRepository, promptCloneRepository } from "@/features/actions/repository";
import { Btn } from "@/shared/components/buttons";
import { SectionLabel } from "@/shared/components/text";
import { Platform } from "@/shared/lib/platform";
import { Ic } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { ShortcutRow } from "../ShortcutRow";
import { StepHeading } from "../StepHeading";
import styles from "./DoneStep.module.css";

export function DoneStep({ onFinish }: { onFinish: () => void }) {
  const state = useAppState();
  const repo = useRepo();
  return (
    <div className={styles.step}>
      <StepHeading title="You're all set" subtitle="Open an existing repository, initialize a new one, or clone from a remote URL." />
      <div className={styles.actions}>
        <Btn
          label="Open Repository…"
          icon={Ic.folderOpen}
          primary
          onClick={() => {
            onFinish();
            void openRepository(state);
          }}
        />
        <Btn
          label="Init Repo"
          icon={Ic.newFolder}
          onClick={() => {
            onFinish();
            void initRepository(state, repo);
          }}
        />
        <Btn
          label="Clone Repo"
          icon={Ic.download}
          onClick={() => {
            onFinish();
            promptCloneRepository(state, repo);
          }}
        />
      </div>
      <div className={styles.shortcuts}>
        <SectionLabel text="KEY SHORTCUTS" />
        <ShortcutRow keys={Platform.isMac ? "⌘K" : "Ctrl+K"} desc="Command Palette (repos, branches, Git actions, profiles)" />
        <ShortcutRow keys={Platform.isMac ? "⌘O" : "Ctrl+O"} desc="Open Repository" />
        <ShortcutRow keys={Platform.isMac ? "⌘1–4" : "Ctrl+1–4"} desc="Switch Changes / Graph / Conflicts / Reflog" />
        <ShortcutRow keys={Platform.isMac ? "⌘B" : "Ctrl+B"} desc="Toggle Sidebar" />
      </div>
    </div>
  );
}
