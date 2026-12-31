import { Btn, IconBtn } from "@/shared/components/buttons";
import { LinearProgress, Skeleton } from "@/shared/components/progress";
import { Segmented } from "@/shared/components/segmented";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Ic, Ico } from "@/shared/theme/icons";
import { type PrFilter, useGitHubStore } from "@/state/githubStore";
import { useUiStore } from "@/state/uiStore";
import styles from "./PullRequestsTab.module.css";

const FILTERS = ["Open", "Closed", "All"];
const filterToLabel = (f: PrFilter) => (f === "closed" ? "Closed" : f === "all" ? "All" : "Open");
const labelToFilter = (l: string): PrFilter => (l === "Closed" ? "closed" : l === "All" ? "all" : "open");

/** Lists GitHub pull requests for the active repository with filter, refresh, and New PR button. */
export function PullRequestsTab() {
  const prs = useGitHubStore((s) => s.prs);
  const prFilter = useGitHubStore((s) => s.prFilter);
  const prsLoading = useGitHubStore((s) => s.prsLoading);
  const prsError = useGitHubStore((s) => s.prsError);
  const selectedPrNumber = useGitHubStore((s) => s.selectedPrNumber);
  const setPrFilter = useGitHubStore((s) => s.setPrFilter);
  const loadPrs = useGitHubStore((s) => s.loadPrs);
  const selectPr = useGitHubStore((s) => s.selectPr);
  const setModal = useUiStore((s) => s.setModal);

  return (
    <div className={cx("col fill", styles.root)}>
      <div className={cx("row shrink0", styles.toolbar)}>
        <Segmented options={FILTERS} selected={filterToLabel(prFilter)} onSelect={(v) => setPrFilter(labelToFilter(v))} />
        <div className="grow" />
        <IconBtn icon={Ic.refresh} size={14} title="Refresh pull requests" onClick={() => void loadPrs()} />
        <Btn label="New PR" primary icon={Ic.add} onClick={() => setModal({ kind: "createPr" })} />
      </div>

      <div className={cx("col grow overlay-scroll", styles.list)}>
        {prsLoading && <LinearProgress />}
        {prsLoading && prs.length === 0 ? (
          <div className={cx("col", styles.skeletonList)}>
            {["70%", "55%", "82%", "60%"].map((w, i) => (
              <div key={i} className={cx("col", styles.skeletonRow)}>
                <Skeleton width={w} height={12} />
                <Skeleton width="42%" height={10} />
              </div>
            ))}
          </div>
        ) : prsError ? (
          <div className={cx("col", styles.empty)}>
            <Ico icon={Ic.error} size={18} tint="var(--err)" />
            <T text={prsError} size={12} color="var(--err)" align="center" />
          </div>
        ) : prs.length === 0 ? (
          <div className={cx("col", styles.empty)}>
            <Ico icon={Ic.gitHub} size={20} tint="var(--outline)" />
            <T text={`No ${prFilter === "all" ? "" : `${prFilter} `}pull requests.`} size={12} color="var(--muted)" />
          </div>
        ) : (
          prs.map((pr) => {
            const active = pr.number === selectedPrNumber;
            return (
              <button
                key={pr.number}
                type="button"
                className={cx("col", styles.item, active && styles.itemSelected)}
                onClick={() => void selectPr(pr.number)}
              >
                <div className={cx("row", styles.titleRow)}>
                  <span className={styles.number}>#{pr.number}</span>
                  <span className={styles.title}>{pr.title}</span>
                </div>
                <div className={cx("row", styles.metaRow)}>
                  {pr.draft && <span className={styles.badgeDraft}>Draft</span>}
                  {pr.state === "closed" && <span className={styles.badgeClosed}>Closed</span>}
                  <span className={styles.meta}>
                    {pr.author} · {pr.headRef} → {pr.baseRef}
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
