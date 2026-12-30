import { type ReactNode, useState } from "react";
import type { CommitSummaryDto, GraphRowDto, StashEntryDto } from "@/ipc/git";
import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { Chevron } from "@/shared/components/layout";
import { useHover } from "@/shared/components/modifiers";
import { SectionLabel, T } from "@/shared/components/text";
import { Ic, Ico } from "@/shared/theme/icons";
import { ts } from "@/shared/theme/theme";

const clip = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

/** Left sidebar: history (recent commits) and stashes (push / preview / apply / pop / drop). */
export function RepoSidebar({ commits, selectedCommitId, stashes, hasRepo, onSelectCommit, onPushStash, onSelectStash, onApplyStash, onPopStash, onDropStash }: {
  commits: GraphRowDto[];
  selectedCommitId: string | null;
  stashes: StashEntryDto[];
  hasRepo: boolean;
  onSelectCommit: (v: string) => void;
  onPushStash: () => void;
  onSelectStash: (v: string) => void;
  onApplyStash: (v: string) => void;
  onPopStash: (v: string) => void;
  onDropStash: (v: string) => void;
}) {
  const [stashesOpen, setStashesOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(true);

  if (!hasRepo) {
    return (
      <div className="fill" style={{ background: "var(--panel)", padding: 14 }}>
        <T text="Open a repository to view history and stashes." size={11.5} color="var(--muted)" />
      </div>
    );
  }

  return (
    <div className="fill" style={{ background: "var(--panel)", overflowY: "auto", overflowX: "hidden", padding: "6px 0" }}>
      <CollapsibleHeader
        title="Stashes"
        count={stashes.length}
        open={stashesOpen}
        onToggle={() => setStashesOpen(!stashesOpen)}
        trailing={
          <Tooltip message="Stash changes">
            <IconBtn icon={Ic.add} size={14} onClick={onPushStash} />
          </Tooltip>
        }
      />
      {stashesOpen &&
        (stashes.length === 0 ? (
          <div style={{ padding: "6px 14px" }}>
            <T text="No stashes" size={11.5} color="var(--muted)" />
          </div>
        ) : (
          stashes.map((s) => (
            <StashRow key={s.reference} stash={s} onSelect={onSelectStash} onApply={onApplyStash} onPop={onPopStash} onDrop={onDropStash} />
          ))
        ))}
      <div style={{ height: 8 }} />
      <CollapsibleHeader title="History" count={commits.length} open={historyOpen} onToggle={() => setHistoryOpen(!historyOpen)} />
      {historyOpen &&
        (commits.length === 0 ? (
          <div style={{ padding: "6px 14px" }}>
            <T text="No commits yet." size={11.5} color="var(--muted)" />
          </div>
        ) : (
          commits.map((row) => (
            <HistoryRow key={row.commit.id} commit={row.commit} selected={row.commit.id === selectedCommitId} onTap={() => onSelectCommit(row.commit.id)} />
          ))
        ))}
    </div>
  );
}

function StashRow({ stash, onSelect, onApply, onPop, onDrop }: {
  stash: StashEntryDto;
  onSelect: (v: string) => void;
  onApply: (v: string) => void;
  onPop: (v: string) => void;
  onDrop: (v: string) => void;
}) {
  const [hov, bind] = useHover();
  const ref = stash.reference;
  return (
    <div
      {...bind}
      className="row"
      onClick={() => onSelect(ref)}
      style={{ height: 32, padding: "0 8px 0 14px", gap: 6, cursor: "pointer", background: hov ? "var(--hover)" : "transparent" }}
    >
      <Ico icon={Ic.stash} size={13} tint="var(--warn)" />
      <div className="grow">
        <T text={stash.message || ref} size={12} maxLines={1} ellipsis />
      </div>
      {hov && (
        <div className="row shrink0" style={{ gap: 1 }}>
          <Tooltip message="Apply stash">
            <IconBtn icon={Ic.play} size={13} color="var(--accent)" onClick={() => onApply(ref)} />
          </Tooltip>
          <Tooltip message="Pop stash">
            <IconBtn icon={Ic.upload} size={13} color="var(--ok)" onClick={() => onPop(ref)} />
          </Tooltip>
          <Tooltip message="Drop stash">
            <IconBtn icon={Ic.delete} size={13} color="var(--err)" onClick={() => onDrop(ref)} />
          </Tooltip>
        </div>
      )}
    </div>
  );
}

function HistoryRow({ commit, selected, onTap }: { commit: CommitSummaryDto; selected: boolean; onTap: () => void }) {
  const [hov, bind] = useHover();
  return (
    <div
      {...bind}
      className="col"
      onClick={onTap}
      style={{ padding: "6px 14px", gap: 1, cursor: "pointer", background: selected ? "var(--selected)" : hov ? "var(--hover)" : "transparent" }}
    >
      <span style={{ ...clip, fontSize: ts(12), fontWeight: selected ? 600 : 500 }}>{commit.subject || "(no message)"}</span>
      <div className="row" style={{ gap: 6 }}>
        <span className="shrink0" style={{ fontFamily: "var(--mono)", fontSize: ts(10), color: selected ? "var(--accent)" : "var(--muted)" }}>
          {commit.shortId}
        </span>
        <span className="grow" style={{ ...clip, fontSize: ts(10.5), color: "var(--muted)" }}>
          {commit.authorName}
        </span>
        <span className="shrink0" style={{ fontSize: ts(10), color: "var(--muted)", whiteSpace: "nowrap" }}>
          {commit.relativeTime}
        </span>
      </div>
    </div>
  );
}

function CollapsibleHeader({ title, count, open, onToggle, trailing }: { title: string; count: number; open: boolean; onToggle: () => void; trailing?: ReactNode }) {
  const [hov, bind] = useHover();
  return (
    <div {...bind} className="row" onClick={onToggle} style={{ height: 28, padding: "0 8px", gap: 4, cursor: "pointer", background: hov ? "var(--hover)" : "transparent" }}>
      <Chevron open={open} />
      <div className="grow">
        <SectionLabel text={`${title.toUpperCase()} (${count})`} />
      </div>
      {trailing}
    </div>
  );
}
