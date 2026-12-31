import { useState } from "react";
import { Btn } from "@/shared/components/buttons";
import { CenteredMessage, SearchBar } from "@/shared/components/surfaces";
import "@/shared/theme/views.css";
import { CommitRow } from "./CommitRow";
import { LANE_W, ROW_H } from "./metrics";
import type { CommitGraphViewProps } from "./types";
import { useScrollWindow } from "./useScrollWindow";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./CommitGraphView.module.css";

const OVERSCAN = 6;

/** Virtualized commit log with a lane column, branch badges, live filter and pagination. */
export function CommitGraphView(props: CommitGraphViewProps) {
  const { page, selectedCommitId, onLoadMore, showGraph = true } = props;
  const [query, setQuery] = useState("");
  const allRows = page?.rows ?? [];

  const q = query.trim().toLowerCase();
  const rows = !q
    ? allRows
    : allRows.filter(({ commit: c }) => [c.subject, c.authorName, c.shortId, ...c.refs].some((s) => s.toLowerCase().includes(q)));

  const hasList = rows.length > 0;
  const { listRef, view, onScroll } = useScrollWindow(hasList);

  if (!allRows.length) return <CenteredMessage text="No commits yet (empty repository)." padding={24} />;

  const maxLanes = Math.min(12, Math.max(1, page?.maxLanes ?? 1));
  const graphW = showGraph ? maxLanes * LANE_W + 10 : 0;
  const count = rows.length + (!q && page?.hasMore && onLoadMore ? 1 : 0);
  const first = Math.max(0, Math.min(count, Math.floor(view.top / ROW_H) - OVERSCAN));
  const last = Math.min(count, Math.ceil((view.top + view.height) / ROW_H) + OVERSCAN);

  const visible = [];
  for (let i = first; i < last; i++) {
    const row = rows[i];
    visible.push(
      row ? (
        <CommitRow
          key={row.commit.id}
          row={row}
          selected={row.commit.id === selectedCommitId}
          showGraph={showGraph}
          graphW={graphW}
          actions={props}
        />
      ) : (
        <div key="more" className={cx("row", styles.loadMore)} style={cssVars({ "--row": `${ROW_H}px` })}>
          <Btn label="Load more commits" onClick={onLoadMore!} />
        </div>
      ),
    );
  }

  return (
    <div className="col fill">
      <SearchBar value={query} onChange={setQuery} placeholder="Filter commits…" />
      <div className="grow">
        {!hasList ? (
          <CenteredMessage text={`No commits match "${query}".`} size={12} padding={20} />
        ) : (
          <div ref={listRef} className={cx("scroll fill", styles.list)} onScroll={onScroll}>
            <div className={styles.canvas} style={cssVars({ "--height": `${count * ROW_H}px` })}>
              <div className={styles.window} style={cssVars({ "--top": `${first * ROW_H}px` })}>
                {visible}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
