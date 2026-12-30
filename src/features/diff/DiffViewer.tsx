import { Fragment } from "react";
import type { DiffResultDto } from "@/ipc/git";
import { Segmented } from "@/shared/components/segmented";
import { Bar, CenteredMessage } from "@/shared/components/surfaces";
import { SectionLabel } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import "@/shared/theme/views.css";
import { DiffLines } from "./DiffLines";
import { DiffStat } from "./DiffStat";
import styles from "./DiffViewer.module.css";

export interface DiffViewerProps {
  diff: DiffResultDto | null;
  loading: boolean;
  sideBySide: boolean;
  showLineNumbers: boolean;
  onToggleSideBySide: (v: boolean) => void;
}

function PathBreadcrumbs({ path }: { path: string }) {
  const parts = path.split("/").filter(Boolean);
  return (
    <div className={cx("row grow", styles.crumbs)} title={path}>
      {parts.map((part, i) => {
        const last = i === parts.length - 1;
        return (
          <Fragment key={`${i}:${part}`}>
            {i > 0 && <span className={styles.sep}>›</span>}
            <span className={last ? styles.crumbCurrent : styles.crumb}>{part}</span>
          </Fragment>
        );
      })}
    </div>
  );
}

/** Diff viewer with breadcrumb header, pill stats, and Unified / Side-by-Side modes. */
export function DiffViewer({ diff: d, loading, sideBySide, showLineNumbers, onToggleSideBySide }: DiffViewerProps) {
  return (
    <div className="col fill">
      <Bar rule="shadow" className={styles.header}>
        {d ? (
          <PathBreadcrumbs path={d.path} />
        ) : (
          <div className="grow">
            <SectionLabel text="DIFF" />
          </div>
        )}
        <div className={cx("row shrink0", styles.trailing)}>
          {d && !d.isBinary && !d.isTooLarge && (
            <div className={cx("row shrink0", styles.stats)}>
              <DiffStat text={`+${d.additions}`} color="var(--ok)" />
              <DiffStat text={`−${d.deletions}`} color="var(--err)" />
            </div>
          )}
          <Segmented
            options={["Unified", "Side by Side"]}
            selected={sideBySide ? "Side by Side" : "Unified"}
            onSelect={(v) => onToggleSideBySide(v === "Side by Side")}
          />
        </div>
      </Bar>
      <div className="grow">
        {loading ? (
          <CenteredMessage text="Loading diff…" />
        ) : !d ? (
          <CenteredMessage text="Select a file or commit to inspect its diff." />
        ) : d.isBinary ? (
          <CenteredMessage text="Binary file — diff preview unavailable." />
        ) : d.isTooLarge ? (
          <CenteredMessage text="Diff is too large to render (>1 MB or >5,000 lines)." color="var(--warn)" />
        ) : !d.hunks.length ? (
          <CenteredMessage text="No textual differences." />
        ) : (
          <DiffLines diff={d} sideBySide={sideBySide} showLineNumbers={showLineNumbers} />
        )}
      </div>
    </div>
  );
}
