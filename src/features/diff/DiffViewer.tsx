import { type CSSProperties, memo } from "react";
import type { DiffLineDto, DiffResultDto } from "@/ipc/git";
import { PanelHeader } from "@/shared/components/layout";
import { Segmented } from "@/shared/components/segmented";
import { T } from "@/shared/components/text";
import { alpha, ts } from "@/shared/theme/theme";
import "@/shared/theme/views.css";

export interface DiffViewerProps {
  diff: DiffResultDto | null;
  loading: boolean;
  sideBySide: boolean;
  showLineNumbers: boolean;
  onToggleSideBySide: (v: boolean) => void;
}

/** Diff viewer with Unified and Side-by-Side modes. */
export function DiffViewer({ diff: d, loading, sideBySide, showLineNumbers, onToggleSideBySide }: DiffViewerProps) {
  const stat = (text: string, color: string) => (
    <div style={{ padding: "2px 6px", borderRadius: 4, background: alpha(color, 0.14), border: `1px solid ${alpha(color, 0.3)}` }}>
      <span style={{ display: "block", fontFamily: "var(--mono)", fontSize: ts(10.5), lineHeight: 1, fontWeight: 600, color }}>{text}</span>
    </div>
  );
  return (
    <div className="col fill">
      <PanelHeader
        title={d ? d.path : "Diff"}
        trailing={
          <>
            {d && !d.isBinary && !d.isTooLarge && (
              <div className="row shrink0" style={{ marginRight: 10, gap: 5 }}>
                {stat(`+${d.additions}`, "var(--ok)")}
                {stat(`−${d.deletions}`, "var(--err)")}
              </div>
            )}
            <Segmented options={["Unified", "Side by Side"]} selected={sideBySide ? "Side by Side" : "Unified"} onSelect={(v) => onToggleSideBySide(v === "Side by Side")} />
          </>
        }
      />
      <div className="grow">
        {loading ? (
          <Message text="Loading diff…" />
        ) : !d ? (
          <Message text="Select a file or commit to inspect its diff." />
        ) : d.isBinary ? (
          <Message text="Binary file — diff preview unavailable." />
        ) : d.isTooLarge ? (
          <Message text="Diff is too large to render (>1 MB or >5,000 lines)." color="var(--warn)" />
        ) : !d.hunks.length ? (
          <Message text="No textual differences." />
        ) : (
          <DiffLines diff={d} sideBySide={sideBySide} showLineNumbers={showLineNumbers} />
        )}
      </div>
    </div>
  );
}

const Message = ({ text, color = "var(--muted)" }: { text: string; color?: string }) => (
  <div className="row fill" style={{ justifyContent: "center" }}>
    <T text={text} color={color} size={12.5} />
  </div>
);

type Row = { header: string } | { header: null; left: DiffLineDto | null; right: DiffLineDto | null };

function flattenUnified(d: DiffResultDto): Row[] {
  return d.hunks.flatMap((h): Row[] => [{ header: h.header }, ...h.lines.map((l): Row => ({ header: null, left: l, right: null }))]);
}

function flattenSideBySide(d: DiffResultDto): Row[] {
  const out: Row[] = [];
  const line = (left: DiffLineDto | null, right: DiffLineDto | null) => out.push({ header: null, left, right });
  for (const h of d.hunks) {
    out.push({ header: h.header });
    const lines = h.lines;
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (l.kind === "context" || l.kind === "header") {
        line(l, l);
        i++;
      } else if (l.kind === "deleted") {
        const next = lines[i + 1];
        if (next?.kind === "added") {
          line(l, next);
          i += 2;
        } else {
          line(l, null);
          i++;
        }
      } else {
        line(null, l);
        i++;
      }
    }
  }
  return out;
}

/** Memoised: the root re-renders on every change, and a diff can be thousands of lines. */
const DiffLines = memo(function DiffLines({ diff, sideBySide, showLineNumbers }: { diff: DiffResultDto; sideBySide: boolean; showLineNumbers: boolean }) {
  const rows = sideBySide ? flattenSideBySide(diff) : flattenUnified(diff);
  const lazy: CSSProperties = { contentVisibility: "auto", containIntrinsicSize: `auto ${sideBySide ? 22 : 19}px` };
  return (
    <div className="scroll fill selectable" style={{ cursor: "text" }}>
      {rows.map((r, i) =>
        r.header !== null ? (
          <div key={i} style={{ padding: "3px 10px", background: "var(--panel)" }}>
            <T text={r.header} mono size={11.5} color="var(--syntax-key)" />
          </div>
        ) : sideBySide ? (
          <div key={i} className="row" style={lazy}>
            <Cell line={r.left} isLeft numbers={showLineNumbers} />
            <div className="shrink0" style={{ width: 1, height: 22, background: "var(--border)" }} />
            <Cell line={r.right} isLeft={false} numbers={showLineNumbers} />
          </div>
        ) : (
          <UnifiedLine key={i} line={r.left!} numbers={showLineNumbers} style={lazy} />
        ),
      )}
    </div>
  );
});

const bgOf = (kind: string) => (kind === "added" ? "var(--diff-add)" : kind === "deleted" ? "var(--diff-del)" : "transparent");

const lineNumber = (n: number | null, width: number, gap: number) => (
  <span className="shrink0" style={{ width, marginRight: gap, textAlign: "right", fontFamily: "var(--mono)", fontSize: ts(11), color: "var(--muted)" }}>
    {n ?? ""}
  </span>
);

const code: CSSProperties = { fontFamily: "var(--mono)", fontSize: ts(12), tabSize: 4 };

function UnifiedLine({ line: l, numbers, style }: { line: DiffLineDto; numbers: boolean; style: CSSProperties }) {
  const prefix = l.kind === "added" ? "+" : l.kind === "deleted" ? "-" : " ";
  const fg = l.kind === "added" ? "var(--ok)" : l.kind === "deleted" ? "var(--err)" : "var(--text)";
  return (
    <div className="row" style={{ alignItems: "flex-start", padding: "1px 8px", background: bgOf(l.kind), ...style }}>
      {numbers && lineNumber(l.oldLine, 38, 6)}
      {numbers && lineNumber(l.newLine, 38, 8)}
      <span className="shrink0" style={{ ...code, color: fg, whiteSpace: "pre", marginRight: 4 }}>{prefix}</span>
      <span className="grow" style={{ ...code, color: "var(--text)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{l.content}</span>
    </div>
  );
}

function Cell({ line: l, isLeft, numbers }: { line: DiffLineDto | null; isLeft: boolean; numbers: boolean }) {
  if (!l) return <div className="grow" style={{ height: 22, padding: "0 6px", background: alpha("var(--field)", 0.4) }} />;
  return (
    <div className="row grow" style={{ padding: "1px 6px", background: bgOf(l.kind) }}>
      {numbers && lineNumber(isLeft ? l.oldLine : l.newLine, 34, 6)}
      <span className="grow" style={{ ...code, color: "var(--text)", whiteSpace: "pre", overflow: "hidden", textOverflow: "ellipsis" }}>{l.content}</span>
    </div>
  );
}
