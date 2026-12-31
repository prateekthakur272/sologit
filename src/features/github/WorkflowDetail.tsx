import { Btn } from "@/shared/components/buttons";
import { CircularProgress, Skeleton } from "@/shared/components/progress";
import { SectionLabel, T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { useGitHubStore } from "@/state/githubStore";
import styles from "./WorkflowDetail.module.css";

function jobStatus(status: string, conclusion: string) {
  if (status !== "completed") return { icon: Ic.history, color: "var(--warn)", label: status.replace(/_/g, " ") };
  if (conclusion === "success") return { icon: Ic.checkCircle, color: "var(--ok)", label: "Passed" };
  if (["failure", "timed_out", "action_required", "cancelled"].includes(conclusion)) {
    return { icon: Ic.error, color: "var(--err)", label: conclusion.replace(/_/g, " ") };
  }
  return { icon: Ic.info, color: "var(--on-surface-variant)", label: conclusion || "Completed" };
}

/** Right-pane detail view showing the selected workflow run and its jobs. */
export function WorkflowDetail() {
  const runs = useGitHubStore((s) => s.workflowRuns);
  const selectedId = useGitHubStore((s) => s.selectedRunId);
  const jobs = useGitHubStore((s) => s.selectedRunJobs);
  const loading = useGitHubStore((s) => s.jobsLoading);

  const run = runs.find((r) => r.id === selectedId) ?? null;

  if (!run) {
    return (
      <div className={cx("col fill", styles.empty)}>
        <Ico icon={Ic.play} size={26} tint="var(--outline)" />
        <T text="Select a workflow run to inspect jobs." size={12.5} color="var(--muted)" />
      </div>
    );
  }

  const runMeta = jobStatus(run.status, run.conclusion);

  return (
    <div className={cx("col fill overlay-scroll", styles.root)}>
      <header className={cx("col shrink0", styles.header)}>
        <div className={cx("row", styles.titleRow)}>
          <Ico icon={runMeta.icon} size={18} tint={runMeta.color} />
          <span className={styles.title}>{run.displayTitle || run.name}</span>
          <span className={styles.number}>#{run.runNumber}</span>
        </div>
        <div className={cx("row", styles.metaRow)}>
          <span
            className={cx(
              styles.pill,
              run.status !== "completed" ? styles.pillWarn : run.conclusion === "success" ? styles.pillOk : styles.pillErr,
            )}
          >
            {runMeta.label}
          </span>
          <span className={styles.meta}>
            {run.name} · triggered by <strong>{run.event}</strong>
            {run.actor ? ` · ${run.actor}` : ""}
          </span>
        </div>
        <div className={cx("row", styles.metaRow)}>
          {run.headBranch && <code className={styles.code}>{run.headBranch}</code>}
          <code className={styles.code}>{run.headSha.slice(0, 7)}</code>
          <div className="grow" />
          <Btn label="Open on GitHub" icon={Ic.open} onClick={() => void Platform.openUrl(run.htmlUrl)} />
        </div>
      </header>

      <div className={cx("col grow", styles.body)}>
        <SectionLabel text={`JOBS (${jobs.length})`} />
        {loading ? (
          <div className={cx("col", styles.jobsList)}>
            <div className={cx("row", styles.loadingRow)}>
              <CircularProgress size={16} />
              <T text="Loading workflow jobs…" size={12} color="var(--muted)" />
            </div>
            <Skeleton width="80%" height={14} />
            <Skeleton width="65%" height={14} />
          </div>
        ) : jobs.length === 0 ? (
          <T text="No jobs reported for this run." size={12} color="var(--muted)" />
        ) : (
          <div className={styles.jobsCard}>
            {jobs.map((job) => {
              const meta = jobStatus(job.status, job.conclusion);
              return (
                <div key={job.id} className={cx("row", styles.jobRow)}>
                  <Ico icon={meta.icon} size={15} tint={meta.color} />
                  <div className={cx("col grow", styles.jobInfo)}>
                    <span className={styles.jobName}>{job.name}</span>
                    <span className={styles.jobMeta}>
                      {meta.label}
                      {job.stepsTotal > 0 ? ` · ${job.stepsTotal} steps` : ""}
                      {job.stepsFailed > 0 ? ` (${job.stepsFailed} failed)` : ""}
                    </span>
                  </div>
                  {job.htmlUrl && <Btn label="View Logs" icon={Ic.open} onClick={() => void Platform.openUrl(job.htmlUrl)} />}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
