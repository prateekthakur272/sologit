import { Fragment } from "react";
import type { WorktreeInfoDto } from "@/ipc/git";
import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { useHover } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";

const slashes = (p: string) => p.replace(/\\/g, "/");

/** Bar for switching between the main and linked `git worktree` lanes, plus quick actions. */
export function WorktreeTabs({ worktrees, activePath, onSelectWorktree, onAddWorktree, onRemoveWorktree }: {
  worktrees: WorktreeInfoDto[];
  activePath: string | null;
  onSelectWorktree: (v: string) => void;
  onAddWorktree: () => void;
  onRemoveWorktree: (v: string) => void;
}) {
  if (worktrees.length === 0) return null;
  return (
    <div className="row shrink0" style={{ position: "relative", height: 32, background: "var(--panel)" }}>
      <div className="shrink0" style={{ padding: "0 6px 0 10px" }}>
        <T text="WORKTREES" size={9.5} weight={700} color="var(--muted)" softWrap={false} />
      </div>
      <div className="grow" style={{ display: "flex", alignSelf: "stretch", overflowX: "auto", overflowY: "hidden" }}>
        {worktrees.map((w, i) => (
          <Fragment key={w.path}>
            {i > 0 && <div className="shrink0" style={{ width: 1, background: "var(--border)" }} />}
            <WorktreeTab
              worktree={w}
              active={activePath !== null && slashes(w.path) === slashes(activePath)}
              onSelect={() => onSelectWorktree(w.path)}
              onRemove={() => onRemoveWorktree(w.path)}
            />
          </Fragment>
        ))}
      </div>
      <div className="shrink0" style={{ width: 1, height: 18, background: "var(--border)" }} />
      <div className="row shrink0" style={{ padding: "0 6px", gap: 4 }}>
        {activePath !== null && (
          <>
            <MiniAction icon={Ic.copy} label="Copy Path" tooltip="Copy active worktree path" onTap={() => void Platform.copy(activePath)} />
            <MiniAction
              icon={Ic.reveal}
              label={Platform.isMac ? "Finder" : "Folder"}
              tooltip={Platform.isMac ? "Reveal active worktree in Finder" : "Open active worktree folder"}
              onTap={() => void Platform.reveal(activePath)}
            />
          </>
        )}
        <MiniAction icon={Ic.add} label="Worktree" tooltip="Add linked worktree" accent onTap={onAddWorktree} />
      </div>
      {/* Drawn over the tabs, as the bar's bottom border. */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, background: "var(--border)", pointerEvents: "none" }} />
    </div>
  );
}

function WorktreeTab({ worktree: w, active, onSelect, onRemove }: { worktree: WorktreeInfoDto; active: boolean; onSelect: () => void; onRemove: () => void }) {
  const [hov, bind] = useHover();
  const label = w.branch ?? (w.isDetached ? "detached" : (w.path.split("/").pop() ?? ""));
  return (
    <Tooltip message={w.path}>
      <div
        {...bind}
        className="row"
        onClick={onSelect}
        style={{
          flex: 1,
          justifyContent: "center",
          gap: 5,
          padding: "0 10px",
          cursor: "pointer",
          background: active ? "var(--bg)" : hov ? "var(--hover)" : "transparent",
          boxShadow: active ? "inset 0 -2px 0 var(--accent)" : undefined,
        }}
      >
        <Ico icon={w.isMain ? Ic.branch : Ic.folderOpen} size={12.5} tint={active ? "var(--accent)" : "var(--muted)"} />
        <T text={label} size={11.5} mono weight={active ? 600 : undefined} color={active ? "var(--text)" : "var(--muted)"} softWrap={false} />
        {w.isMain && label !== "main" && (
          <div style={{ padding: "1px 4px", borderRadius: 3, background: alpha("var(--border)", 0.6) }}>
            <span style={{ display: "block", fontSize: ts(9), lineHeight: 1, fontWeight: 600, color: "var(--muted)" }}>primary</span>
          </div>
        )}
        {!w.isMain && hov && (
          <Tooltip message="Remove worktree">
            <IconBtn icon={Ic.close} size={12} color="var(--err)" onClick={onRemove} />
          </Tooltip>
        )}
      </div>
    </Tooltip>
  );
}

function MiniAction({ icon, label, tooltip, onTap, accent = false }: { icon: IconData; label: string; tooltip: string; onTap: () => void; accent?: boolean }) {
  const [hov, bind] = useHover();
  const fg = accent ? "var(--accent)" : "var(--muted)";
  return (
    <Tooltip message={tooltip}>
      <div
        {...bind}
        className="row"
        role="button"
        onClick={onTap}
        style={{
          height: 22,
          gap: 4,
          padding: "0 7px",
          borderRadius: 4,
          cursor: "pointer",
          background: hov ? "var(--hover)" : "var(--field)",
          border: `1px solid ${accent ? alpha("var(--accent)", 0.45) : "var(--border)"}`,
        }}
      >
        <Ico icon={icon} size={11.5} tint={hov ? "var(--text)" : fg} />
        <span style={{ fontSize: ts(10.5), lineHeight: 1, fontWeight: accent ? 600 : 500, color: hov ? "var(--text)" : fg, whiteSpace: "nowrap" }}>{label}</span>
      </div>
    </Tooltip>
  );
}
