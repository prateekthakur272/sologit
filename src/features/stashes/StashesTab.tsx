import { promptStashChanges } from "@/features/actions/stashes";
import { Btn } from "@/shared/components/buttons";
import { Bar, CenteredMessage } from "@/shared/components/surfaces";
import { SectionLabel } from "@/shared/components/text";
import { Ic } from "@/shared/theme/icons";
import { useRepoStore } from "@/state/repoStore";
import { StashRow } from "./StashRow";
import { cx } from "@/shared/lib/css";
import styles from "./StashesTab.module.css";

export function StashesTab() {
  const stashes = useRepoStore((s) => s.stashes);
  return (
    <>
      <Bar className={styles.header}>
        <SectionLabel text={`STASHES (${stashes.length})`} />
        <div className="grow" />
        <Btn label="New Stash" icon={Ic.add} primary onClick={() => promptStashChanges()} />
      </Bar>
      <div className={cx("grow", styles.scroll)}>
        {!stashes.length ? (
          <CenteredMessage text="No stashes yet. Save work-in-progress changes anytime." padding={24} align="center" />
        ) : (
          <div className={styles.list}>
            {stashes.map((s) => (
              <StashRow key={s.reference} stash={s} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
