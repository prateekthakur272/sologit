import { initRepository, openRepository, promptCloneRepository } from "@/features/actions/repository";
import { Btn } from "@/shared/components/buttons";
import { SectionLabel, T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { cx } from "@/shared/lib/css";
import { Ic, Ico } from "@/shared/theme/icons";
import { selectProfileForRepo, useAppStore } from "@/state/appStore";
import { useUiStore } from "@/state/uiStore";
import styles from "./Welcome.module.css";

/** Shown while no repository is open. */
export function Welcome() {
  const openPreferences = useUiStore((s) => s.openPreferences);
  const repositories = useAppStore((s) => s.repositories);
  const profiles = useAppStore((s) => s.profiles);
  const repoProfiles = useAppStore((s) => s.repoProfiles);
  const selectRepository = useAppStore((s) => s.selectRepository);

  return (
    <div className={cx("col fill", styles.page)}>
      <div className={cx("col", styles.center)}>
        <div className={cx("row", styles.logo)}>
          <Ico icon={Ic.logo} tint="var(--primary)" size={30} />
        </div>
        <div className={styles.title}>
          <T text={AppConfig.NAME} size={28} weight={700} />
        </div>
        <div className={styles.tagline}>
          <T text="An independent, local-first desktop Git client." color="var(--on-surface-variant)" />
        </div>
        <div className={cx("row", styles.actions)}>
          <Btn label="Open Repository" primary icon={Ic.folderOpen} onClick={() => void openRepository()} />
          <Btn label="Init Repo" icon={Ic.newFolder} onClick={() => void initRepository({ announce: false })} />
          <Btn
            label="Clone Repo"
            icon={Ic.download}
            onClick={() =>
              promptCloneRepository({
                confirm: "Choose Destination…",
                pickerTitle: "Select Clone Destination Folder",
                announceFailure: false,
              })
            }
          />
          <Btn label="Preferences" icon={Ic.settings} onClick={() => openPreferences()} />
        </div>

        {repositories.length > 0 && (
          <div className={cx("col", styles.recents)}>
            <SectionLabel text="RECENT REPOSITORIES" />
            <div className={styles.grid}>
              {repositories.slice(0, 6).map((repo) => {
                const prof = selectProfileForRepo({ ...useAppStore.getState(), profiles, repoProfiles }, repo.path);
                return (
                  <button key={repo.path} type="button" className={cx("col", styles.repoCard)} onClick={() => selectRepository(repo.path)}>
                    <div className={cx("row", styles.repoTop)}>
                      <Ico icon={Ic.folder} size={16} tint="var(--primary)" />
                      {prof && <span className={styles.repoTag}>{prof.label}</span>}
                    </div>
                    <span className={styles.repoName}>{repo.name}</span>
                    <span className={styles.repoPath}>{repo.path}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
