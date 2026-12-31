/** The left pane: the Changes, History and Stashes tabs. */
import { ChangesTab } from "@/features/changes/ChangesTab";
import { PullRequestsTab } from "@/features/github/PullRequestsTab";
import { WorkflowsTab } from "@/features/github/WorkflowsTab";
import { HistoryTab } from "@/features/history/HistoryTab";
import { StashesTab } from "@/features/stashes/StashesTab";
import { Tabs } from "@/shared/components/layout";
import { cx } from "@/shared/lib/css";
import { useGitHubStore } from "@/state/githubStore";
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
  const hasGitHub = useGitHubStore((s) => s.activeRemote !== null && s.activeAccountId !== null);
  const prsCount = useGitHubStore((s) => s.prs.length);
  const runsCount = useGitHubStore((s) => s.workflowRuns.length);
  const selected = isHistoryTab(centerTab)
    ? "History"
    : centerTab === "Stashes"
      ? "Stashes"
      : centerTab === "PRs" && hasGitHub
        ? "PRs"
        : centerTab === "Workflows" && hasGitHub
          ? "Workflows"
          : "Changes";
  const items = hasGitHub ? ["Changes", "History", "Stashes", "PRs", "Workflows"] : ["Changes", "History", "Stashes"];
  const counts: Record<string, number> = {
    Changes: changesCount,
    History: historyCount,
    Stashes: stashesCount,
    PRs: prsCount,
    Workflows: runsCount,
  };

  return (
    <div className={cx("col fill", styles.pane)}>
      <div className={cx("shrink0", styles.tabBar)}>
        <Tabs
          items={items}
          selected={selected}
          badge={(tab) => (counts[tab] > 0 || tab === "Changes" || tab === "History" ? String(counts[tab]) : "")}
          onSelect={(tab) => setCenterTab(tab as "Changes" | "History" | "Stashes" | "PRs" | "Workflows")}
        />
      </div>
      <div className="col grow">
        {selected === "Stashes" ? (
          <StashesTab />
        ) : selected === "History" ? (
          <HistoryTab />
        ) : selected === "PRs" ? (
          <PullRequestsTab />
        ) : selected === "Workflows" ? (
          <WorkflowsTab />
        ) : (
          <ChangesTab />
        )}
      </div>
    </div>
  );
}
