import { useState } from "react";
import { Tooltip } from "@/shared/components/Tooltip";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { useHover } from "@/shared/components/modifiers";
import { SectionLabel, T } from "@/shared/components/text";
import { Ic } from "@/shared/theme/icons";
import { alpha, gitStatusColor, ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

function FileRow({ path, status, selected, onClick }: { path: string; status: string; selected: boolean; onClick: () => void }) {
  const [hov, bind] = useHover();
  const color = gitStatusColor(status);
  const slash = path.lastIndexOf("/");
  return (
    <div {...bind} onClick={onClick} className="row shrink0" style={{ height: 30, padding: "0 10px", gap: 8, cursor: "pointer", background: selected ? "var(--selected)" : hov ? "var(--hover)" : "transparent" }}>
      <div className="row shrink0" style={{ width: 17, height: 17, justifyContent: "center", borderRadius: 3, background: alpha(color, 0.16) }}>
        <span style={{ fontFamily: "var(--mono)", fontSize: ts(10), fontWeight: 700, lineHeight: 1, color }}>{status}</span>
      </div>
      <span className="grow" style={{ fontFamily: "var(--mono)", whiteSpace: "pre", overflow: "hidden", textOverflow: "ellipsis" }}>
        <span style={{ fontSize: ts(11.5), fontWeight: selected ? 600 : 500 }}>{path.slice(slash + 1)}</span>
        {slash >= 0 && <span style={{ fontSize: ts(10.5), color: "var(--muted)" }}>{`  ${path.slice(0, slash + 1)}`}</span>}
      </span>
    </div>
  );
}

export function CommitFilesPanel({ state, repo }: { state: AppState; repo: RepoController }) {
  const [query, setQuery] = useState("");
  const cid = repo.selectedCommitId;
  if (cid === null) return null;
  const commit = repo.graph?.rows.find((r) => r.commit.id === cid)?.commit;
  const q = query.trim().toLowerCase();
  const files = q ? repo.commitFiles.filter((f) => f.path.toLowerCase().includes(q) || f.status.toLowerCase().includes(q)) : repo.commitFiles;
  const sig = repo.selectedCommitSignature;
  const sigColor = sig?.status === "Good" ? "var(--ok)" : sig?.status === "Bad" ? "var(--err)" : "var(--muted)";
  const badge = { fontFamily: "var(--mono)", fontSize: ts(9.5), lineHeight: 1 } as const;
  return (
    <div className="col fill" style={{ background: "var(--panel)" }}>
      <div className="col shrink0" style={{ padding: "8px 10px 7px", gap: 4, borderBottom: `1px solid ${alpha("var(--border)", 0.7)}` }}>
        <div className="row" style={{ gap: 6 }}>
          <SectionLabel text={`FILES (${repo.commitFiles.length})`} />
          {commit && <span style={{ ...badge, fontWeight: 600, color: "var(--accent)", padding: "1.5px 5px", borderRadius: 3, background: alpha("var(--accent)", 0.14) }}>{commit.shortId}</span>}
          <div className="grow" />
          {sig && <span style={{ ...badge, color: sigColor, padding: "2px 5px", borderRadius: 3, background: alpha(sigColor, 0.16) }}>{sig.status}</span>}
        </div>
        {commit && (
          <span style={{ fontSize: ts(11.5), fontWeight: 600, lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {commit.subject || "(no message)"}
          </span>
        )}
        <div className="row" style={{ gap: 6, marginTop: 2 }}>
          <div className="grow">
            <Field value={query} onChange={setQuery} placeholder="Filter files…" />
          </div>
          {query && <IconBtn icon={Ic.close} size={13} onClick={() => setQuery("")} />}
        </div>
      </div>
      <div className="grow" style={{ overflowY: "auto" }}>
        {!files.length ? (
          <div style={{ padding: 16 }}>
            <T text={`No files match "${query}".`} color="var(--muted)" size={11.5} align="center" />
          </div>
        ) : (
          <div style={{ padding: "4px 0" }}>
            {files.map((f) => (
              <Tooltip key={f.path} message={f.path}>
                <div style={{ width: "100%", minWidth: 0 }}>
                  <FileRow path={f.path} status={f.status} selected={f.path === repo.selectedCommitFilePath} onClick={() => void repo.selectCommitFile(f.path)} />
                </div>
              </Tooltip>
            ))}
          </div>
        )}
      </div>
      <div className="row shrink0" style={{ flexWrap: "wrap", gap: "4px 6px", padding: "6px 10px", borderTop: `1px solid ${alpha("var(--border)", 0.6)}` }}>
        <Btn label="Cherry-pick" icon={Ic.commit} onClick={() => void repo.cherryPickCommit(cid).then((ok) => ok && state.showToast("Cherry-picked commit"))} />
        <Btn label="Revert" icon={Ic.history} onClick={() => void repo.revertCommit(cid).then((ok) => ok && state.showToast("Reverted commit"))} />
      </div>
    </div>
  );
}
