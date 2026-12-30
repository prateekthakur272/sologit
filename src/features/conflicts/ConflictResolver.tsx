import type { ConflictFileDto } from "@/ipc/git";
import { Btn } from "@/shared/components/buttons";
import { Clickable } from "@/shared/components/modifiers";
import { SectionLabel, T } from "@/shared/components/text";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import "@/shared/theme/views.css";

export interface ConflictResolverViewProps {
  conflictedFiles: string[];
  selectedFile: ConflictFileDto | null;
  mutating: boolean;
  onSelectFile: (path: string) => void;
  onAutoResolveAll: (strategy: string) => void;
  onResolveBlock: (path: string, blockIndex: number, choice: string) => void;
  onAbortMerge: () => void;
  onContinueRebase: () => void;
  onAbortRebase: () => void;
}

const message = (text: string) => (
  <div className="row fill" style={{ justifyContent: "center" }}>
    <T text={text} color="var(--muted)" size={12.5} />
  </div>
);

/** Conflict resolver: auto-resolve strategies, per-block 3-way cards and merge/rebase recovery. */
export function ConflictResolverView({ conflictedFiles, selectedFile: file, mutating, onSelectFile, onAutoResolveAll, onResolveBlock, onAbortMerge, onContinueRebase, onAbortRebase }: ConflictResolverViewProps) {
  if (!conflictedFiles.length) {
    return (
      <div className="col fill" style={{ alignItems: "center", justifyContent: "center", gap: 8, padding: 24 }}>
        <Ico icon={Ic.checkCircle} tint="var(--ok)" size={32} />
        <T text="No merge conflicts." color="var(--muted)" size={12.5} />
      </div>
    );
  }

  const enabled = !mutating;
  return (
    <div className="col fill">
      <div className="row shrink0" style={{ flexWrap: "wrap", gap: 6, padding: "8px 10px", background: "var(--panel)", boxShadow: "inset 0 -1px 0 var(--border)" }}>
        <div className="shrink0">
          <SectionLabel text="AUTO-RESOLVE" />
        </div>
        <Btn label="Smart" primary enabled={enabled} onClick={() => onAutoResolveAll("smart")} />
        <Btn label="All Ours" enabled={enabled} onClick={() => onAutoResolveAll("ours")} />
        <Btn label="All Theirs" enabled={enabled} onClick={() => onAutoResolveAll("theirs")} />
        <Btn label="Keep Both" enabled={enabled} onClick={() => onAutoResolveAll("both_ours_first")} />
        <div style={{ width: 8 }} />
        <Btn label="Abort Merge" danger enabled={enabled} onClick={onAbortMerge} />
        <Btn label="Continue Rebase" enabled={enabled} onClick={onContinueRebase} />
        <Btn label="Abort Rebase" danger enabled={enabled} onClick={onAbortRebase} />
      </div>
      <div className="row shrink0" style={{ height: 36, gap: 6, padding: "4px 10px", alignItems: "stretch", overflowX: "auto" }}>
        {conflictedFiles.map((path) => {
          const sel = file?.path === path;
          return (
            <Clickable key={path} onClick={() => onSelectFile(path)} pointer radius={5} className="shrink0">
              <div
                className="row"
                style={{ height: "100%", gap: 5, padding: "0 10px", borderRadius: 5, background: sel ? alpha("var(--err)", 0.2) : "var(--field)", border: `1px solid ${sel ? "var(--err)" : "var(--border)"}` }}
              >
                <Ico icon={Ic.warning} tint="var(--err)" size={12} />
                <T text={path.split("/").pop()!} size={11.5} mono color={sel ? "var(--err)" : "var(--text)"} softWrap={false} />
              </div>
            </Clickable>
          );
        })}
      </div>
      <div className="grow">
        {!file ? (
          message("Select a conflicted file above to resolve.")
        ) : !file.blocks.length ? (
          message(`No conflict markers found in ${file.path}.`)
        ) : (
          <div className="col scroll fill" style={{ gap: 10, padding: 10 }}>
            {file.blocks.map((b) => (
              <div key={b.index} className="shrink0" style={{ borderRadius: 8, overflow: "hidden", background: "var(--panel)", border: "1px solid var(--border)" }}>
                <div className="row" style={{ flexWrap: "wrap", justifyContent: "space-between", gap: 6, padding: "6px 10px", background: "var(--field)" }}>
                  <T text={`Conflict #${b.index + 1} (L${b.startLine}–L${b.endLine})`} size={11.5} weight={600} mono />
                  <div className="row" style={{ flexWrap: "wrap", columnGap: 6, rowGap: 4 }}>
                    <Btn label="Accept Ours" enabled={enabled} onClick={() => onResolveBlock(file.path, b.index, "ours")} />
                    <Btn label="Accept Theirs" enabled={enabled} onClick={() => onResolveBlock(file.path, b.index, "theirs")} />
                    <Btn label="Keep Both" enabled={enabled} onClick={() => onResolveBlock(file.path, b.index, "both_ours_first")} />
                  </div>
                </div>
                <div className="row" style={{ alignItems: "flex-start" }}>
                  <SidePane label={`OURS (${b.oursLabel})`} text={b.ours} bg="var(--diff-add)" labelColor="var(--ok)" />
                  {b.base !== null && (
                    <>
                      <div className="shrink0" style={{ width: 1, height: 80, background: "var(--border)" }} />
                      <SidePane label="BASE" text={b.base} bg="var(--field)" labelColor="var(--muted)" />
                    </>
                  )}
                  <div className="shrink0" style={{ width: 1, height: 80, background: "var(--border)" }} />
                  <SidePane label={`THEIRS (${b.theirsLabel})`} text={b.theirs} bg="var(--diff-del)" labelColor="var(--err)" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SidePane({ label, text, bg, labelColor }: { label: string; text: string; bg: string; labelColor: string }) {
  return (
    <div className="col grow" style={{ gap: 4, padding: 8, background: bg }}>
      <T text={label} size={10} weight={700} color={labelColor} />
      <span
        className="selectable"
        style={{ fontFamily: "var(--mono)", fontSize: ts(12), tabSize: 4, color: text ? "var(--text)" : "var(--muted)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
      >
        {text || "(empty)"}
      </span>
    </div>
  );
}
