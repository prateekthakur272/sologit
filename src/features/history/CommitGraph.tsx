import { useLayoutEffect, useRef, useState } from "react";
import type { CommitGraphPageDto, GraphRowDto } from "@/ipc/git";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { menuDivider, type MenuItem, showContextMenu } from "@/shared/components/contextMenu";
import { Field } from "@/shared/components/field";
import { useHover } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import { Platform } from "@/shared/lib/platform";
import { Ic } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import "@/shared/theme/views.css";

export const kLaneColorsDark = ["#6ee7b7", "#60a5fa", "#c084fc", "#fbbf24", "#f87171", "#22d3ee", "#f472b6", "#a3e635", "#fb923c", "#34d399"];

export const kLaneColorsLight = ["#059669", "#2563eb", "#7c3aed", "#d97706", "#dc2626", "#0891b2", "#db2777", "#65a30d", "#ea580c", "#0d9488"];

export function laneColor(index: number, { dark = true }: { dark?: boolean } = {}): string {
  const palette = dark ? kLaneColorsDark : kLaneColorsLight;
  return palette[Math.abs(index) % palette.length];
}

/** The same colour, following the theme in effect (see views.css). */
const laneVar = (index: number) => `var(--lane-${Math.abs(index) % kLaneColorsDark.length})`;

/**
 * Color-coded parallel rails, smooth merge curves, and the commit node of one row.
 * Without `dark` the lane colours follow the theme.
 */
export function GraphLanePainter({ row, laneWidth, dotRadius, cutoutColor, dark, width, height }: {
  row: GraphRowDto;
  laneWidth: number;
  dotRadius: number;
  cutoutColor: string;
  dark?: boolean;
  width: number;
  height: number;
}) {
  const laneX = (lane: number) => lane * laneWidth + laneWidth * 0.5;
  const color = (i: number) => (dark === undefined ? laneVar(i) : laneColor(i, { dark }));
  const cy = height * 0.5;

  const edges = row.edges.map((e, i) => {
    const a = laneX(e.fromLane);
    const b = laneX(e.toLane);
    let d: string;
    if (e.isPassThrough) d = `M${a} 0L${a} ${height}`;
    else if (e.isIncoming) d = e.fromLane === e.toLane ? `M${a} 0L${b} ${cy}` : `M${a} 0C${a} ${cy * 0.55} ${b} ${cy * 0.45} ${b} ${cy}`;
    else if (e.isOutgoing)
      d =
        e.fromLane === e.toLane
          ? `M${a} ${cy}L${b} ${height}`
          : `M${a} ${cy}C${a} ${cy + (height - cy) * 0.45} ${b} ${cy + (height - cy) * 0.55} ${b} ${height}`;
    else return null;
    return <path key={i} d={d} fill="none" strokeWidth={2.1} strokeLinecap="round" style={{ stroke: color(e.colorIndex) }} />;
  });

  const x = laneX(row.lane);
  const c = color(row.colorIndex);
  const isHead = row.commit.refs.some((r) => r.startsWith("HEAD"));
  const isMerge = row.commit.parentIds.length > 1;
  const dot = (r: number, fill: string) => <circle cx={x} cy={cy} r={r} style={{ fill }} />;

  return (
    <svg width={width} height={height} style={{ display: "block", flex: "none", overflow: "visible" }} aria-hidden="true">
      {edges}
      {isHead ? (
        <>
          {/* Soft halo around HEAD commit node. */}
          {dot(dotRadius + 3, alpha(c, 0.22))}
          {dot(dotRadius + 0.5, c)}
          {dot(dotRadius - 1.8, cutoutColor)}
          {dot(dotRadius - 2.6, c)}
        </>
      ) : isMerge ? (
        <>
          {/* Hollow double-ring for merge commits. */}
          {dot(dotRadius + 0.5, c)}
          {dot(dotRadius - 1.5, cutoutColor)}
        </>
      ) : (
        <>
          {/* Solid node with a thin background cutout ring. */}
          {dot(dotRadius + 1.2, cutoutColor)}
          {dot(dotRadius, c)}
        </>
      )}
    </svg>
  );
}

export interface CommitGraphViewProps {
  page: CommitGraphPageDto | null;
  selectedCommitId: string | null;
  onSelectCommit: (commitId: string) => void;
  onLoadMore?: (() => void) | null;
  onCherryPick?: ((commitId: string) => void) | null;
  onRevert?: ((commitId: string) => void) | null;
  onCreateTag?: ((commitId: string) => void) | null;
  onRebaseOnto?: ((commitId: string) => void) | null;
  onTimeTravel?: ((commitId: string, mode: string) => void) | null;
  onBranchFromCommit?: ((commitId: string) => void) | null;
  onResetToCommit?: ((commitId: string, mode: string) => void) | null;
  showGraph?: boolean;
}

const ROW_H = 58;

const LANE_W = 15;

const OVERSCAN = 6;

/** Virtualized commit log with a lane column, branch badges, live filter and pagination. */
export function CommitGraphView(props: CommitGraphViewProps) {
  const { page, selectedCommitId, onLoadMore, showGraph = true } = props;
  const [query, setQuery] = useState("");
  const [view, setView] = useState({ top: 0, height: 800 });
  const list = useRef<HTMLDivElement>(null);
  const allRows = page?.rows ?? [];

  const q = query.trim().toLowerCase();
  const rows = !q
    ? allRows
    : allRows.filter(({ commit: c }) =>
        [c.subject, c.authorName, c.shortId, ...c.refs].some((s) => s.toLowerCase().includes(q)),
      );

  const hasList = rows.length > 0;
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const sync = () => setView({ top: el.scrollTop, height: el.clientHeight });
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasList]);

  if (!allRows.length) {
    return (
      <div className="row fill" style={{ justifyContent: "center", padding: 24 }}>
        <T text="No commits yet (empty repository)." color="var(--muted)" size={12.5} />
      </div>
    );
  }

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
        <CommitRow key={row.commit.id} row={row} selected={row.commit.id === selectedCommitId} showGraph={showGraph} graphW={graphW} actions={props} />
      ) : (
        <div key="more" className="row" style={{ height: ROW_H, justifyContent: "center" }}>
          <Btn label="Load more commits" onClick={onLoadMore!} />
        </div>
      ),
    );
  }

  return (
    <div className="col fill">
      <div className="row shrink0" style={{ gap: 6, padding: "6px 10px", background: "var(--panel)", borderBottom: "1px solid var(--border)" }}>
        <div className="grow">
          <Field value={query} onChange={setQuery} placeholder="Filter commits…" />
        </div>
        {query && <IconBtn icon={Ic.close} size={13} onClick={() => setQuery("")} />}
      </div>
      <div className="grow">
        {!hasList ? (
          <div className="row fill" style={{ justifyContent: "center", padding: 20 }}>
            <T text={`No commits match "${query}".`} color="var(--muted)" size={12} />
          </div>
        ) : (
          <div ref={list} className="scroll fill" onScroll={(e) => setView({ top: e.currentTarget.scrollTop, height: e.currentTarget.clientHeight })}>
            <div style={{ height: count * ROW_H, position: "relative" }}>
              <div style={{ position: "absolute", top: first * ROW_H, left: 0, right: 0 }}>{visible}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (!parts[0]) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function commitMenu(row: GraphRowDto, a: CommitGraphViewProps): MenuItem[] {
  const c = row.commit;
  const { onCherryPick, onRevert, onCreateTag, onRebaseOnto, onTimeTravel, onBranchFromCommit, onResetToCommit } = a;
  const time: MenuItem[] = [];
  if (onTimeTravel) time.push({ label: "Detach HEAD Here", icon: Ic.history, action: () => onTimeTravel(c.id, "detach") });
  if (onBranchFromCommit) time.push({ label: "Branch from Here…", icon: Ic.branch, action: () => onBranchFromCommit(c.id) });
  if (onTimeTravel) time.push({ label: "Keep Reset Here", icon: Ic.history, action: () => onTimeTravel(c.id, "keep") });
  if (onResetToCommit) {
    if (onTimeTravel || onBranchFromCommit) time.push(menuDivider);
    time.push(
      { label: "Reset Branch (Soft)", icon: Ic.history, action: () => onResetToCommit(c.id, "soft") },
      { label: "Reset Branch (Mixed)", icon: Ic.history, action: () => onResetToCommit(c.id, "mixed") },
      { label: "Reset Branch (Hard)…", icon: Ic.warning, danger: true, action: () => onResetToCommit(c.id, "hard") },
    );
  }
  return [
    { label: "Copy Commit SHA", icon: Ic.copy, action: () => void Platform.copy(c.id) },
    { label: `Copy Short SHA (${c.shortId})`, icon: Ic.code, action: () => void Platform.copy(c.shortId) },
    { label: "Copy Commit Message", icon: Ic.edit, action: () => void Platform.copy(c.subject) },
    ...(onCherryPick || onRevert ? [menuDivider] : []),
    ...(onCherryPick ? [{ label: "Cherry-pick Commit", icon: Ic.commit, action: () => onCherryPick(c.id) }] : []),
    ...(onRevert ? [{ label: "Revert Commit", icon: Ic.history, action: () => onRevert(c.id) }] : []),
    ...(onCreateTag ? [{ label: "Create Tag Here…", icon: Ic.tag, action: () => onCreateTag(c.id) }] : []),
    ...(onRebaseOnto ? [{ label: "Rebase Current Branch Here", icon: Ic.branch, action: () => onRebaseOnto(c.id) }] : []),
    ...(time.length ? [menuDivider, { label: "Time Travel", icon: Ic.history, submenu: time }] : []),
  ];
}

const plain = (size: number, lineHeight: number, color: string, weight?: number) =>
  ({ fontSize: ts(size), lineHeight, color, fontWeight: weight }) as const;

const oneLine = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

function CommitRow({ row, selected, showGraph, graphW, actions }: {
  row: GraphRowDto;
  selected: boolean;
  showGraph: boolean;
  graphW: number;
  actions: CommitGraphViewProps;
}) {
  const [hov, bind] = useHover();
  const c = row.commit;
  const lc = laneVar(row.colorIndex);
  const body = c.body.trim().split("\n")[0];

  return (
    <div
      {...bind}
      className="row"
      aria-selected={selected}
      onClick={() => actions.onSelectCommit(c.id)}
      onContextMenu={(e) => {
        e.preventDefault();
        showContextMenu(commitMenu(row, actions), { x: e.clientX, y: e.clientY });
      }}
      style={{
        height: ROW_H,
        padding: `0 12px 0 ${showGraph ? 0 : 12}px`,
        cursor: "pointer",
        background: selected ? "var(--selected)" : hov ? "var(--hover)" : "transparent",
        borderLeft: `2.5px solid ${selected ? lc : "transparent"}`,
        borderBottom: `1px solid ${alpha("var(--border)", 0.35)}`,
      }}
    >
      {showGraph && (
        <div className="shrink0" style={{ width: graphW, marginRight: 6 }}>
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
      <div className="col grow" style={{ gap: 3, justifyContent: "center" }}>
        <div className="row" style={{ gap: 6 }}>
          <span className="grow" style={{ ...plain(12.2, 1.2, "var(--text)", selected ? 600 : 500), ...oneLine }}>{c.subject || "(no message)"}</span>
          {c.parentIds.length > 1 && (
            <span className="shrink0" style={{ padding: "1.5px 4px", borderRadius: 3, background: alpha("var(--muted)", 0.16), ...plain(8.5, 1, "var(--muted)", 700) }}>MERGE</span>
          )}
        </div>
        {body && <span style={{ ...plain(10.5, 1.15, alpha("var(--muted)", 0.85)), ...oneLine }}>{body}</span>}
        <div className="row" style={{ gap: 5 }}>
          {c.refs.slice(0, 2).map((r) => (
            <span
              key={r}
              className="shrink0"
              style={{
                maxWidth: 96,
                padding: "1.5px 5px",
                borderRadius: 3,
                background: `color-mix(in srgb, ${lc} var(--lane-badge-a), transparent)`,
                border: `0.8px solid ${alpha(lc, 0.45)}`,
                ...plain(9.5, 1, lc, 600),
                ...oneLine,
              }}
            >
              {r}
            </span>
          ))}
          <span className="shrink0" style={{ fontFamily: "var(--mono)", ...plain(10, 1, "var(--muted)") }}>{c.shortId}</span>
          <span className="row shrink0" style={{ width: 15, height: 15, justifyContent: "center", borderRadius: "50%", background: alpha(lc, 0.2) }}>
            <span style={plain(7.5, 1, lc, 700)}>{initials(c.authorName)}</span>
          </span>
          <span className="grow" style={{ ...plain(10.5, 1, "var(--muted)"), ...oneLine }}>{c.authorName}</span>
          <span className="shrink0" style={{ ...plain(10, 1, "var(--muted)"), whiteSpace: "nowrap" }}>{c.relativeTime}</span>
        </div>
      </div>
    </div>
  );
}
