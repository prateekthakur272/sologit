/** The left pane: the Changes, History and Stashes tabs. */
import { ChangesTab } from "@/features/changes/ChangesTab";
import { HistoryTab } from "@/features/history/HistoryTab";
import { StashesTab } from "@/features/stashes/StashesTab";
import { Tabs } from "@/shared/components/layout";
import { cx } from "@/shared/lib/css";
import { useRepoStore } from "@/state/repoStore";
import { isHistoryTab } from "./isHistoryTab";
import styles from "./RepositoryPane.module.css";

export function RepositoryPane() {
  const centerTab = useRepoStore((s) => s.centerTab);
  const setCenterTab = useRepoStore((s) => s.setCenterTab);
  const changesCount = useRepoStore((s) => {
    let n = 0;
    for (const e of s.status) {
      if (e.isStaged) n++;
      if (e.isUnstaged) n++;
    }
    return n;
  });
  const historyCount = useRepoStore((s) => s.graph?.rows.length ?? 0);
  const stashesCount = useRepoStore((s) => s.stashes.length);
  const selected = isHistoryTab(centerTab) ? "History" : centerTab === "Stashes" ? "Stashes" : "Changes";
  const counts: Record<string, number> = { Changes: changesCount, History: historyCount, Stashes: stashesCount };

  return (
    <div className={cx("col fill", styles.pane)}>
      <div className={cx("shrink0", styles.tabBar)}>
        <Tabs
          items={["Changes", "History", "Stashes"]}
          selected={selected}
          badge={(tab) => String(counts[tab])}
          onSelect={(tab) => setCenterTab(tab as "Changes" | "History" | "Stashes")}
        />
      </div>
      <div className="col grow">{selected === "Stashes" ? <StashesTab /> : selected === "History" ? <HistoryTab /> : <ChangesTab />}</div>
    </div>
  );
}
