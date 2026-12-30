import type { GraphRowDto } from "@/ipc/git";
import { showContextMenu } from "@/shared/components/contextMenu";
import { HoverRow } from "@/shared/components/surfaces";
import { commitMenu } from "./commitMenu";
import { GraphLanePainter } from "./GraphLanePainter";
import { laneVar } from "./laneColors";
import { LANE_W, ROW_H } from "./metrics";
import type { CommitGraphViewProps } from "./types";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./CommitRow.module.css";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (!parts[0]) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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
  const lc = laneVar(row.colorIndex);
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
      style={cssVars({ "--row": `${ROW_H}px`, "--lane": lc })}
    >
      {(hov) => (
        <>
          {showGraph && (
            <div className={cx("shrink0", styles.graph)} style={cssVars({ "--width": `${graphW}px` })}>
              <GraphLanePainter
                row={row}
                laneWidth={LANE_W}
                dotRadius={4.5}
                cutoutColor={selected ? "var(--selected)" : hov ? "var(--hover)" : "var(--bg)"}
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
            {body && <span className={styles.body}>{body}</span>}
            <div className={cx("row", styles.metaRow)}>
              {c.refs.slice(0, 2).map((r) => (
                <span
                  key={r}

                  className={cx("shrink0", styles.ref)}
                  style={cssVars({ "--lane": lc })}
                >
                  {r}
                </span>
              ))}
              <span className={cx("shrink0", styles.shortId)}>{c.shortId}</span>
              <span className={cx("row shrink0", styles.avatar)} style={cssVars({ "--lane": lc })}>
                <span className={styles.initials} style={cssVars({ "--lane": lc })}>
                  {initials(c.authorName)}
                </span>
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
