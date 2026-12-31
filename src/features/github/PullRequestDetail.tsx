import { checkoutPullRequest } from "@/features/actions/github";
import { Btn } from "@/shared/components/buttons";
import { CircularProgress } from "@/shared/components/progress";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { useGitHubStore } from "@/state/githubStore";
import styles from "./PullRequestDetail.module.css";

/** Right-pane detail view for the selected GitHub pull request. */
export function PullRequestDetail() {
  const pr = useGitHubStore((s) => s.selectedPr);
  const loading = useGitHubStore((s) => s.prDetailLoading);

  if (loading) {
    return (
      <div className={cx("col fill", styles.empty)}>
        <CircularProgress size={22} />
        <T text="Loading pull request…" size={12.5} color="var(--muted)" />
      </div>
    );
  }
  if (!pr) {
    return (
      <div className={cx("col fill", styles.empty)}>
        <Ico icon={Ic.gitHub} size={26} tint="var(--outline)" />
        <T text="Select a pull request to inspect details." size={12.5} color="var(--muted)" />
      </div>
    );
  }

  return (
    <div className={cx("col fill overlay-scroll", styles.root)}>
      <header className={cx("col shrink0", styles.header)}>
        <div className={cx("row", styles.titleRow)}>
          <span className={styles.title}>{pr.title}</span>
          <span className={styles.number}>#{pr.number}</span>
        </div>
        <div className={cx("row", styles.metaRow)}>
          <span className={cx(styles.pill, pr.merged ? styles.pillMerged : pr.state === "open" ? styles.pillOpen : styles.pillClosed)}>
            {pr.merged ? "Merged" : pr.draft ? "Draft" : pr.state === "open" ? "Open" : "Closed"}
          </span>
          <span className={styles.meta}>
            {pr.author} wants to merge <code>{pr.headRef}</code> into <code>{pr.baseRef}</code>
          </span>
        </div>
        <div className={cx("row", styles.statsRow)}>
          <span className={styles.statAdd}>+{pr.additions}</span>
          <span className={styles.statDel}>−{pr.deletions}</span>
          <span className={styles.meta}>
            {pr.changedFiles} {pr.changedFiles === 1 ? "file" : "files"} · {pr.comments} {pr.comments === 1 ? "comment" : "comments"}
          </span>
        </div>
        <div className={cx("row", styles.actions)}>
          <Btn label={`Checkout pr-${pr.number}`} primary icon={Ic.branch} onClick={() => void checkoutPullRequest(pr.number)} />
          <Btn label="Open on GitHub" icon={Ic.open} onClick={() => void Platform.openUrl(pr.htmlUrl)} />
        </div>
      </header>

      <div className={cx("grow selectable", styles.body)}>
        {pr.body.trim() ? (
          <pre className={styles.description}>{pr.body}</pre>
        ) : (
          <T text="No description provided." size={12.5} color="var(--muted)" />
        )}
      </div>
    </div>
  );
}
