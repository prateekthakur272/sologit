import { useState } from "react";
import { clip, Empty, FilterField, GroupLabel, line, list } from "@/shared/components/dropdown";
import { useHover } from "@/shared/components/modifiers";
import { Ic, Ico } from "@/shared/theme/icons";
import { ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { confirmMerge } from "./branchActions";

export function MergeBranchPicker({ state, repo, currentBranch, onClose }: { state: AppState; repo: RepoController; currentBranch: string; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const branches = (repo.snapshot?.branches ?? []).filter((b) => !b.isCurrent && (!q || b.name.toLowerCase().includes(q)));
  const local = branches.filter((b) => !b.isRemote);
  const remote = branches.filter((b) => b.isRemote);

  const row = (name: string, isRemote: boolean) => (
    <MergeRow
      key={`${isRemote}:${name}`}
      name={name}
      isRemote={isRemote}
      onTap={() => {
        onClose();
        confirmMerge(state, repo, name, currentBranch);
      }}
    />
  );

  return (
    <>
      <div className="shrink0" style={{ padding: "10px 12px" }}>
        <FilterField value={query} onChange={setQuery} placeholder="Filter branch to merge…" />
      </div>
      {line}
      <div className="grow" style={list}>
        {local.length === 0 && remote.length === 0 ? (
          <Empty text="No branches available to merge." />
        ) : (
          <>
            {local.length > 0 && (
              <>
                <GroupLabel text={`LOCAL BRANCHES (${local.length})`} />
                {local.map((b) => row(b.name, false))}
              </>
            )}
            {remote.length > 0 && (
              <>
                <GroupLabel text={`REMOTE BRANCHES (${remote.length})`} />
                {remote.map((b) => row(b.name, true))}
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}

function MergeRow({ name, isRemote, onTap }: { name: string; isRemote: boolean; onTap: () => void }) {
  const [hov, bind] = useHover();
  return (
    <div {...bind} className="row" onClick={onTap} style={{ height: 32, padding: "0 12px", gap: 7, cursor: "pointer", background: hov ? "var(--hover)" : "transparent" }}>
        <Ico icon={isRemote ? Ic.remote : Ic.branch} size={13} tint={isRemote ? "var(--muted)" : "var(--accent)"} />
        <span className="grow" style={{ ...clip, fontFamily: "var(--mono)", fontSize: ts(12), color: isRemote ? "var(--muted)" : "var(--text)" }}>
          {name}
        </span>
        {hov && <span style={{ fontSize: ts(10.5), fontWeight: 600, color: "var(--accent)" }}>Merge</span>}
    </div>
  );
}
