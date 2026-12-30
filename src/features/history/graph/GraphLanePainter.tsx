import type { GraphRowDto } from "@/ipc/git";
import { alpha } from "@/shared/theme/theme";
import { laneColor, laneVar } from "./laneColors";
import styles from "./GraphLanePainter.module.css";
import { cssVars } from "@/shared/lib/css";

/**
 * Color-coded parallel rails, smooth merge curves, and the commit node of one row.
 * Without `dark` the lane colours follow the theme.
 */
export function GraphLanePainter({
  row,
  laneWidth,
  dotRadius,
  cutoutColor,
  dark,
  width,
  height,
}: {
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
    return (
      <path
        key={i}
        d={d}
        fill="none"
        strokeWidth={2.1}
        strokeLinecap="round"
        className={styles.edge}
        style={cssVars({ "--paint": color(e.colorIndex) })}
      />
    );
  });

  const x = laneX(row.lane);
  const c = color(row.colorIndex);
  const isHead = row.commit.refs.some((r) => r.startsWith("HEAD"));
  const isMerge = row.commit.parentIds.length > 1;
  const dot = (r: number, fill: string) => <circle cx={x} cy={cy} r={r} className={styles.node} style={cssVars({ "--paint": fill })} />;

  return (
    <svg width={width} height={height} className={styles.svg} aria-hidden="true">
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
