import { cx } from "@/shared/lib/css";
import { Ic, Ico } from "@/shared/theme/icons";
import { useGitHubStore } from "@/state/githubStore";
import { useRepoStore } from "@/state/repoStore";
import styles from "./CheckBadge.module.css";

/** Compact TopBar pill displaying the most recent GitHub Actions workflow run state. */
export function CheckBadge() {
  const runs = useGitHubStore((s) => s.workflowRuns);
  const remote = useGitHubStore((s) => s.activeRemote);
  const selectWorkflowRun = useGitHubStore((s) => s.selectWorkflowRun);
  const setCenterTab = useRepoStore((s) => s.setCenterTab);

  const latest = runs[0];
  if (!remote || !latest) return null;

  const isPending = latest.status !== "completed";
  const isFail = !isPending && ["failure", "timed_out", "action_required", "cancelled"].includes(latest.conclusion);
  const isSuccess = !isPending && latest.conclusion === "success";
  const icon = isFail ? Ic.error : isPending ? Ic.history : isSuccess ? Ic.checkCircle : Ic.info;
  const color = isFail ? "var(--err)" : isPending ? "var(--warn)" : isSuccess ? "var(--ok)" : "var(--on-surface-variant)";
  const stateLabel = isPending
    ? latest.status.replace(/_/g, " ")
    : isSuccess
      ? "passed"
      : latest.conclusion
        ? latest.conclusion.replace(/_/g, " ")
        : "completed";
  const label = `${latest.name}: ${stateLabel}`;

  const openRun = () => {
    void selectWorkflowRun(latest.id);
    setCenterTab("Workflows");
  };

  return (
    <button
      type="button"
      className={cx(
        "row shrink0",
        styles.badge,
        isFail && styles.fail,
        isPending && styles.pending,
        !isFail && !isPending && !isSuccess && styles.neutral,
      )}
      onClick={openRun}
      title={`${latest.displayTitle || latest.name} (#${latest.runNumber}) — click to open Workflows`}
    >
      <Ico icon={icon} size={12} tint={color} />
      <span className={styles.text}>{label}</span>
    </button>
  );
}
