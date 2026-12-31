import type { GraphRowDto } from "@/ipc/git";
import { showContextMenu } from "@/shared/components/contextMenu";
import { HoverRow } from "@/shared/components/surfaces";
import { cssVars, cx } from "@/shared/lib/css";
import { commitMenu } from "./commitMenu";
import { GraphLanePainter } from "./GraphLanePainter";
import { LANE_W, ROW_H } from "./metrics";
import type { CommitGraphViewProps } from "./types";
import styles from "./CommitRow.module.css";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (!parts[0]) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function refClass(ref: string): string {
  if (ref.includes("HEAD")) return styles.refHead;
  if (ref.startsWith("tag:")) return styles.refTag;
  return "";
}

export function CommitRow({
  row,
  selected,
  showGraph,
  graphW,
  actions,
}: {
  row: GraphRowDto;
  selected: boolean;
  showGraph: boolean;
  graphW: number;
  actions: CommitGraphViewProps;
}) {
  const c = row.commit;
  const body = c.body.trim().split("\n")[0];

  return (
    <HoverRow
      selected={selected}
      aria-selected={selected}
      onClick={() => actions.onSelectCommit(c.id)}
      onContextMenu={(e) => {
        e.preventDefault();
        showContextMenu(commitMenu(row, actions), { x: e.clientX, y: e.clientY });
      }}
      className={cx("row", styles.row, !showGraph && styles.plain, selected && styles.selected)}
      style={cssVars({ "--row": `${ROW_H}px` })}
    >
      {(hov) => (
        <>
          {showGraph && (
            <div className={cx("shrink0", styles.graph)} style={cssVars({ "--width": `${graphW}px` })}>
              <GraphLanePainter
                row={row}
                laneWidth={LANE_W}
                dotRadius={4.5}
                cutoutColor={selected ? "var(--primary-container)" : hov ? "var(--hover-tint)" : "var(--window)"}
                width={graphW}
                height={ROW_H - 1}
              />
            </div>
          )}
          <div className={cx("col grow", styles.text)}>
            <div className={cx("row", styles.titleRow)}>
              <span className={cx("grow", styles.subject, selected && styles.selected)}>{c.subject || "(no message)"}</span>
              {c.parentIds.length > 1 && <span className={cx("shrink0", styles.merge)}>MERGE</span>}
            </div>
            {body && <span className={cx(styles.body, selected && styles.selected)}>{body}</span>}
            <div className={cx("row", styles.metaRow, selected && styles.selected)}>
              {c.refs.slice(0, 2).map((r) => (
                <span key={r} className={cx("shrink0", styles.ref, refClass(r))}>
                  {r}
                </span>
              ))}
              <span className={cx("shrink0", styles.shortId)}>{c.shortId}</span>
              <span className={cx("shrink0", styles.avatar)}>
                <span className={styles.initials}>{initials(c.authorName)}</span>
              </span>
              <span className={cx("grow", styles.author)}>{c.authorName}</span>
              <span className={cx("shrink0", styles.time)}>{c.relativeTime}</span>
            </div>
          </div>
        </>
      )}
    </HoverRow>
  );
}
