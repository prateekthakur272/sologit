import { useState } from "react";
import { copyWithToast } from "@/features/actions/clipboard";
import { gitInstallGuide } from "@/features/git-setup/installGuide";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { T } from "@/shared/components/text";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { FeatureBullet } from "../FeatureBullet";
import { cx } from "@/shared/lib/css";
import styles from "./WelcomeStep.module.css";

/** Introduces the app and checks that Git is installed. */
export function WelcomeStep() {
  const missingGit = useRepoStore((s) => s.missingGit);
  const gitVer = useRepoStore((s) => s.gitVersion);
  const showToast = useUiStore((s) => s.showToast);
  const [checkingGit, setCheckingGit] = useState(false);

  const recheckGit = async () => {
    setCheckingGit(true);
    await useRepoStore.getState().init();
    setCheckingGit(false);
    showToast(useRepoStore.getState().missingGit ? "Git is still not found on PATH" : "Git detected");
  };
  const { command: cmd, url, osName } = gitInstallGuide();
  return (
    <div className={styles.step}>
      <div className={cx("row", styles.intro)}>
        <div className={cx("row shrink0", styles.logo)}>
          <Ico icon={Ic.logo} size={28} tint="var(--accent)" />
        </div>
        <div className={cx("col grow", styles.introText)}>
          <T text="Local-first Git without the clutter" size={16} weight={700} />
          <T
            text="Powered by Rust (gitoxide) for fast local reads and your system Git CLI for safe mutations."
            size={12}
            color="var(--muted)"
          />
        </div>
      </div>
      <div className={cx(styles.git, missingGit && styles.missing)}>
        <div className={cx("row", styles.status)}>
          <Ico icon={missingGit ? Ic.warning : Ic.checkCircle} size={16} tint={missingGit ? "var(--warn)" : "var(--ok)"} />
          <div className="grow">
            <T
              text={missingGit ? "Git CLI not found on PATH" : gitVer ? `Git detected (${gitVer})` : "Ready to inspect local repositories"}
              size={12.5}
              weight={600}
            />
          </div>
          <Btn label={checkingGit ? "Checking…" : "Check Again"} enabled={!checkingGit} onClick={() => void recheckGit()} />
        </div>
        {missingGit ? (
          <>
            <T text={`Install Git for ${osName} to enable staging, commits, branches, and remotes:`} size={11.5} color="var(--muted)" />
            <div className={cx("row", styles.commandRow)}>
              <div className={cx("grow", styles.command)}>
                <T text={cmd} mono size={11.5} />
              </div>
              <IconBtn icon={Ic.copy} size={14} onClick={() => copyWithToast(cmd, "Copied install command")} />
              <Btn label="Download" onClick={() => void Platform.openUrl(url)} />
            </div>
          </>
        ) : (
          <T
            text="Your hooks, GPG/SSH signing, credential helpers, and includeIf rules continue working natively."
            size={11.5}
            color="var(--muted)"
          />
        )}
      </div>
      <FeatureBullet icon={Ic.branch} text="Parallel commit-graph lanes, merge curves, and worktree tabs" />
      <FeatureBullet icon={Ic.compare} text="Virtualized Unified & Side-by-Side diffs with List / Tree changes view" />
      <FeatureBullet icon={Ic.history} text="Built-in 3-way conflict resolver and safe Reflog time travel" />
    </div>
  );
}
