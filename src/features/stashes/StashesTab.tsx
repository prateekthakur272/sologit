import { AppMenus } from "@/features/menu/menus";
import { Tooltip } from "@/shared/components/Tooltip";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { useHover } from "@/shared/components/modifiers";
import { SectionLabel, T } from "@/shared/components/text";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

function StashRow({ state, repo, s }: { state: AppState; repo: RepoController; s: RepoController["stashes"][number] }) {
  const [hov, bind] = useHover();
  const done = (verb: string) => (ok: boolean) => ok && state.showToast(`${verb} ${s.reference}`);
  return (
    <div
      {...bind}
      className="col"
      onClick={() => void repo.selectStash(s.reference)}
      style={{ gap: 6, padding: "8px 12px", cursor: "pointer", background: hov ? "var(--hover)" : "transparent", borderBottom: `1px solid ${alpha("var(--border)", 0.4)}` }}
    >
      <div className="row" style={{ gap: 6 }}>
        <Ico icon={Ic.stash} size={13} tint="var(--warn)" />
        <span className="grow" style={{ fontSize: ts(12.5), fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {s.message || s.reference}
        </span>
      </div>
      <div className="row" style={{ gap: 6 }} onClick={(e) => e.stopPropagation()}>
        <span style={{ fontFamily: "var(--mono)", fontSize: ts(10.5), lineHeight: 1, color: "var(--muted)" }}>{s.reference}</span>
        <div className="grow" />
        <Btn label="Branch" onClick={() => AppMenus.stashToBranch(state, repo, s.reference)} />
        <Btn label="Apply" onClick={() => void repo.applyStash(s.reference).then(done("Applied"))} />
        <Btn label="Pop" primary onClick={() => void repo.popStash(s.reference).then(done("Popped"))} />
        <Tooltip message="Drop stash">
          <IconBtn
            icon={Ic.delete}
            size={14}
            color="var(--err)"
            onClick={() => {
              state.modal = { kind: "confirm", title: "Drop Stash", message: `Permanently drop ${s.reference}?`, confirm: "Drop", onOk: () => void repo.dropStash(s.reference).then(done("Dropped")) };
            }}
          />
        </Tooltip>
      </div>
    </div>
  );
}

export function StashesTab({ state, repo }: { state: AppState; repo: RepoController }) {
  return (
    <>
      <div className="row shrink0" style={{ height: 40, padding: "0 12px", background: "var(--panel)", borderBottom: "1px solid var(--border)" }}>
        <SectionLabel text={`STASHES (${repo.stashes.length})`} />
        <div className="grow" />
        <Btn label="New Stash" icon={Ic.add} primary onClick={() => AppMenus.stashChanges(state, repo)} />
      </div>
      <div className="grow" style={{ overflowY: "auto" }}>
        {!repo.stashes.length ? (
          <div className="row fill" style={{ justifyContent: "center", padding: 24 }}>
            <T text="No stashes yet. Save work-in-progress changes anytime." color="var(--muted)" size={12.5} align="center" />
          </div>
        ) : (
          <div style={{ padding: "6px 0" }}>
            {repo.stashes.map((s) => (
              <StashRow key={s.reference} state={state} repo={repo} s={s} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
