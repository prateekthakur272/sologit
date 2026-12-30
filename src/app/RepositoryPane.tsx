/** The left pane: the Changes, History and Stashes tabs. */
import { ChangesTab } from "@/features/changes/ChangesTab";
import { HistoryTab } from "@/features/history/HistoryTab";
import { StashesTab } from "@/features/stashes/StashesTab";
import { Tabs } from "@/shared/components/layout";
import { useRepo } from "@/state/context";
import { isHistoryTab } from "./isHistoryTab";
import { cx } from "@/shared/lib/css";
import styles from "./RepositoryPane.module.css";

export function RepositoryPane() {
  const repo = useRepo();
  const selected = isHistoryTab(repo.centerTab) ? "History" : repo.centerTab === "Stashes" ? "Stashes" : "Changes";
  const counts: Record<string, number> = {
    Changes: repo.status.filter((e) => e.isStaged).length + repo.status.filter((e) => e.isUnstaged).length,
    History: repo.graph?.rows.length ?? 0,
    Stashes: repo.stashes.length,
  };
  return (
    <div className={cx("col fill", styles.pane)}>
      <div className={cx("shrink0", styles.tabBar)}>
        <Tabs
          items={["Changes", "History", "Stashes"]}
          selected={selected}
          badge={(tab) => String(counts[tab])}
          onSelect={(tab) => repo.setCenterTab(tab)}
        />
      </div>
      <div className="col grow">{selected === "Stashes" ? <StashesTab /> : selected === "History" ? <HistoryTab /> : <ChangesTab />}</div>
    </div>
  );
}
