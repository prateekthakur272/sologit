import { initRepository, openRepository, promptCloneRepository } from "@/features/actions/repository";
import { Btn } from "@/shared/components/buttons";
import { T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { cx } from "@/shared/lib/css";
import styles from "./Welcome.module.css";

/** Shown while no repository is open. */
export function Welcome() {
  const state = useAppState();
  const repo = useRepo();
  return (
    <div className={cx("col fill", styles.page)}>
      <div className={cx("col", styles.center)}>
        <Ico icon={Ic.logo} tint="var(--accent)" size={52} />
        <div className={styles.title}>
          <T text={AppConfig.NAME} size={26} weight={700} />
        </div>
        <div className={styles.tagline}>
          <T text="An independent, local-first desktop Git client." color="var(--muted)" />
        </div>
        <div className={cx("row", styles.actions)}>
          <Btn label="Open Repository" primary icon={Ic.folderOpen} onClick={() => void openRepository(state)} />
          <Btn label="Init Repo" icon={Ic.newFolder} onClick={() => void initRepository(state, repo, { announce: false })} />
          <Btn
            label="Clone Repo"
            icon={Ic.download}
            onClick={() =>
              promptCloneRepository(state, repo, {
                confirm: "Choose Destination…",
                pickerTitle: "Select Clone Destination Folder",
                announceFailure: false,
              })
            }
          />
          <Btn label="Preferences" icon={Ic.settings} onClick={() => state.openPreferences()} />
        </div>
      </div>
    </div>
  );
}
