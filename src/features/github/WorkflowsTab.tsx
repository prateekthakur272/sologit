import { useEffect } from "react";
import { IconBtn } from "@/shared/components/buttons";
import { LinearProgress, Skeleton } from "@/shared/components/progress";
import { Segmented } from "@/shared/components/segmented";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Ic, Ico } from "@/shared/theme/icons";
import { useGitHubStore } from "@/state/githubStore";
import { useRepoStore } from "@/state/repoStore";
import styles from "./WorkflowsTab.module.css";

function statusMeta(status: string, conclusion: string) {
  if (status !== "completed") return { icon: Ic.history, color: "var(--warn)", label: status.replace(/_/g, " ") };
  if (conclusion === "success") return { icon: Ic.checkCircle, color: "var(--ok)", label: "success" };
  if (["failure", "timed_out", "action_required", "cancelled"].includes(conclusion)) {
    return { icon: Ic.error, color: "var(--err)", label: conclusion.replace(/_/g, " ") };
  }
  return { icon: Ic.info, color: "var(--on-surface-variant)", label: conclusion || "completed" };
}

/** Left-pane panel listing GitHub Actions workflow runs for the active repository. */
export function WorkflowsTab() {
  const runs = useGitHubStore((s) => s.workflowRuns);
  const loading = useGitHubStore((s) => s.workflowRunsLoading);
  const error = useGitHubStore((s) => s.workflowRunsError);
  const filter = useGitHubStore((s) => s.workflowBranchFilter);
  const selectedId = useGitHubStore((s) => s.selectedRunId);
  const setFilter = useGitHubStore((s) => s.setWorkflowBranchFilter);
  const loadRuns = useGitHubStore((s) => s.loadWorkflowRuns);
  const selectRun = useGitHubStore((s) => s.selectWorkflowRun);
  const activeBranch = useRepoStore((s) => (s.snapshot?.info.isDetached ? null : (s.snapshot?.info.headName ?? null)));

  useEffect(() => {
    if (runs.length === 0 && !loading && !error) {
      void loadRuns(filter === "current" ? activeBranch : null);
    }
    // Load once when switching to the Workflows panel if empty.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={cx("col fill", styles.root)}>
      <div className={cx("row shrink0", styles.toolbar)}>
        <Segmented
          options={["All", "Branch"]}
          selected={filter === "current" ? "Branch" : "All"}
          onSelect={(v) => setFilter(v === "Branch" ? "current" : "all", activeBranch)}
        />
        <div className="grow" />
        <IconBtn
          icon={Ic.refresh}
          size={14}
          title="Refresh workflows"
          onClick={() => void loadRuns(filter === "current" ? activeBranch : null)}
        />
      </div>

      <div className={cx("col grow overlay-scroll", styles.list)}>
        {loading && <LinearProgress className={styles.progressBar} />}
        {loading && runs.length === 0 ? (
          <div className={cx("col", styles.skeletonList)}>
            {["68%", "54%", "76%", "62%", "48%"].map((w, i) => (
              <div key={i} className={cx("col", styles.skeletonRow)}>
                <Skeleton width={w} height={12} />
                <Skeleton width="44%" height={10} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className={cx("col", styles.empty)}>
            <Ico icon={Ic.error} size={18} tint="var(--err)" />
            <T text={error} size={12} color="var(--err)" align="center" />
          </div>
        ) : runs.length === 0 ? (
          <div className={cx("col", styles.empty)}>
            <Ico icon={Ic.play} size={20} tint="var(--outline)" />
            <T
              text={filter === "current" && activeBranch ? `No workflow runs on "${activeBranch}".` : "No workflow runs found."}
              size={12}
              color="var(--muted)"
              align="center"
            />
          </div>
        ) : (
          runs.map((run) => {
            const meta = statusMeta(run.status, run.conclusion);
            const active = run.id === selectedId;
            return (
              <button
                key={run.id}
                type="button"
                className={cx("row", styles.item, active && styles.itemSelected)}
                onClick={() => void selectRun(run.id)}
              >
                <Ico icon={meta.icon} size={16} tint={meta.color} />
                <div className={cx("col grow", styles.body)}>
                  <div className={cx("row", styles.titleRow)}>
                    <span className={styles.title}>{run.displayTitle || run.name}</span>
                    <span className={styles.runNum}>#{run.runNumber}</span>
                  </div>
                  <div className={cx("row", styles.metaRow)}>
                    <span className={styles.workflow}>{run.name}</span>
                    {run.headBranch && <span className={styles.branch}>{run.headBranch}</span>}
                    <span className={styles.sha}>{run.headSha.slice(0, 7)}</span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
