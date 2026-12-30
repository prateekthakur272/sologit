import { AppMenus } from "@/features/menu/menus";
import { useHover } from "@/shared/components/modifiers";
import { SectionLabel } from "@/shared/components/text";
import { shortId } from "@/shared/lib/format";
import { Ic, Ico } from "@/shared/theme/icons";
import { ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { CommitGraphView } from "./CommitGraph";

export function HistoryTab({ state, repo }: { state: AppState; repo: RepoController }) {
  const on = state.settings.showCommitGraph;
  const [hov, bind] = useHover();
  const report = (ok: boolean, good: string, bad: string) => state.showToast(ok ? good : (repo.error ?? bad));
  return (
    <>
      <div className="row shrink0" style={{ height: 36, padding: "0 10px", background: "var(--panel)", borderBottom: "1px solid var(--border)" }}>
        <SectionLabel text={`COMMITS (${repo.graph?.rows.length ?? 0})`} />
        <div className="grow" />
        <div
          {...bind}
          role="checkbox"
          aria-checked={on}
          className="row"
          onClick={() => state.updateSettings({ showCommitGraph: !on })}
          style={{ gap: 5, padding: "3px 6px", borderRadius: 4, cursor: "pointer", background: hov ? "var(--hover)" : "transparent" }}
        >
          <div className="row" style={{ width: 13, height: 13, justifyContent: "center", borderRadius: 3, background: on ? "var(--accent)" : "transparent", border: `1.2px solid ${on ? "var(--accent)" : "var(--muted)"}` }}>
            {on && <Ico icon={Ic.check} size={10} tint="var(--on-title)" />}
          </div>
          <span style={{ fontSize: ts(11.5), lineHeight: 1, fontWeight: 500, color: on ? "var(--text)" : "var(--muted)" }}>Graph</span>
        </div>
      </div>
      <div className="col grow">
        <CommitGraphView
          page={repo.graph}
          selectedCommitId={repo.selectedCommitId}
          showGraph={on}
          onSelectCommit={(id: string) => void repo.selectCommit(id)}
          onLoadMore={() => void repo.loadMoreCommits()}
          onCherryPick={(id: string) => void repo.cherryPickCommit(id).then((ok) => ok && state.showToast("Cherry-picked commit"))}
          onRevert={(id: string) => void repo.revertCommit(id).then((ok) => ok && state.showToast("Reverted commit"))}
          onCreateTag={(id: string) => AppMenus.createTag(state, repo, { target: id })}
          onRebaseOnto={(id: string) => AppMenus.startRebase(state, repo, { target: id })}
          onTimeTravel={(id: string, mode: string) => {
            const short = shortId(id);
            state.modal = {
              kind: "confirm", title: `Time Travel (${mode})`, confirm: "Time Travel",
              message:
                mode === "detach"
                  ? `Detach HEAD at ${short} to inspect this snapshot without moving your branch?`
                  : `Keep-reset HEAD to ${short} (aborts safely if local changes conflict)?`,
              onOk: () => void repo.timeTravelTo(id, mode).then((ok) => report(ok, `Moved HEAD to ${short} (${mode})`, "Time travel failed")),
            };
          }}
          onBranchFromCommit={(id: string) => {
            const short = shortId(id);
            state.modal = {
              kind: "prompt", title: "Branch from Commit", label: `New branch name starting at ${short}`, initial: "", confirm: "Create & Switch",
              onOk: async (name) => {
                const t = name.trim();
                if (!t) return;
                report(await repo.createBranch(t, { startPoint: id, checkout: true }), `Switched to "${t}" at ${short}`, "Failed to create branch");
              },
            };
          }}
          onResetToCommit={(id: string, mode: string) => {
            const short = shortId(id);
            if (mode === "hard") {
              state.modal = {
                kind: "confirm", title: "Hard Reset", confirm: "Reset Hard",
                message: `Hard reset current branch to ${short}? All uncommitted and staged changes will be permanently discarded.`,
                onOk: () => void repo.resetToCommit(id, mode).then((ok) => report(ok, `Hard reset to ${short}`, "Reset failed")),
              };
            } else void repo.resetToCommit(id, mode).then((ok) => report(ok, `Reset (${mode}) to ${short}`, "Reset failed"));
          }}
        />
      </div>
    </>
  );
}
