import { promptStashChanges } from "@/features/actions/stashes";
import { Btn } from "@/shared/components/buttons";
import { Bar, CenteredMessage } from "@/shared/components/surfaces";
import { SectionLabel } from "@/shared/components/text";
import { Ic } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { StashRow } from "./StashRow";
import { cx } from "@/shared/lib/css";
import styles from "./StashesTab.module.css";

export function StashesTab() {
  const state = useAppState();
  const repo = useRepo();
  return (
    <>
      <Bar className={styles.header}>
        <SectionLabel text={`STASHES (${repo.stashes.length})`} />
        <div className="grow" />
        <Btn label="New Stash" icon={Ic.add} primary onClick={() => promptStashChanges(state, repo)} />
      </Bar>
      <div className={cx("grow", styles.scroll)}>
        {!repo.stashes.length ? (
          <CenteredMessage text="No stashes yet. Save work-in-progress changes anytime." padding={24} align="center" />
        ) : (
          <div className={styles.list}>
            {repo.stashes.map((s) => (
              <StashRow key={s.reference} stash={s} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
