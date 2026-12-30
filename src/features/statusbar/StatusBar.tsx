import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { Clickable } from "@/shared/components/modifiers";
import { PopupRow, rectOf, showAnchoredPopup } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { IssueReport, Platform } from "@/shared/lib/platform";
import { Ic } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

export function StatusBar({ state, repo }: { state: AppState; repo: RepoController }) {
  const info = repo.snapshot?.info;
  const id = repo.identity;
  const identity = id && id.email ? `${id.name} <${id.email}>` : "No identity";
  const manage = () => {
    state.prefsSection = "Profiles";
    state.modal = { kind: "settings" };
  };
  const switchProfile = async (e: React.MouseEvent) => {
    if (!state.profiles.length) return manage();
    const picked = await showAnchoredPopup<string>({
      anchor: rectOf(e.currentTarget),
      builder: (close) => (
        <>
          {state.profiles.map((p) => (
            <PopupRow key={p.id} onClick={() => close(p.id)}>
              <div className="col">
                <T text={p.label} size={12} weight={600} />
                <T text={`${p.name} <${p.email}>`} size={11} color="var(--muted)" />
              </div>
            </PopupRow>
          ))}
          <PopupRow onClick={() => close("__manage__")}>
            <T text="Manage Profiles…" size={11.5} color="var(--accent)" />
          </PopupRow>
        </>
      ),
    });
    if (picked === "__manage__") return manage();
    const prof = state.profiles.find((p) => p.id === picked);
    if (!prof) return;
    if (await repo.applyIdentity({ name: prof.name, email: prof.email, sshKeyPath: prof.sshKeyPath })) {
      state.assignProfileToRepo(repo.activePath!, prof.id);
      state.showToast(`Applied profile "${prof.label}" to repo`);
    }
  };

  return (
    <div className="row shrink0" style={{ height: 24, padding: "0 10px", gap: 12, background: "var(--panel)", boxShadow: "inset 0 1px 0 var(--border)" }}>
      <div className="row shrink0" style={{ gap: 2 }}>
        <IconBtn icon={Ic.sidebar} size={15} color={state.sidebarVisible ? "var(--accent)" : "var(--muted)"} onClick={() => (state.sidebarVisible = !state.sidebarVisible)} />
        <IconBtn icon={Ic.settings} size={15} onClick={() => (state.modal = { kind: "settings" })} />
        {state.availableUpdate !== null && (
          <Tooltip message={`Update available: ${state.availableUpdate} — click to download`}>
            <IconBtn icon={Ic.download} size={15} color="var(--accent)" onClick={() => (state.modal = { kind: "updateAvailable", version: state.availableUpdate! })} />
          </Tooltip>
        )}
        <IconBtn icon={Ic.gitHub} size={15} onClick={() => (state.modal = { kind: "developer" })} />
        <Tooltip message="Report an issue">
          <IconBtn icon={Ic.bug} size={15} onClick={() => void Platform.openUrl(IssueReport.url())} />
        </Tooltip>
      </div>
      {info ? (
        <>
          <Tooltip message="Show working tree changes (⌘1)">
            <Clickable pointer onClick={() => repo.setCenterTab("Changes")}>
              <T text={`${repo.snapshot?.stagedCount ?? 0} staged · ${repo.snapshot?.unstagedCount ?? 0} unstaged`} size={11} color="var(--muted)" softWrap={false} />
            </Clickable>
          </Tooltip>
          <div className="row grow">
            <Tooltip message="Switch local repo profile (.git/config)">
              <Clickable pointer onClick={switchProfile} style={{ minWidth: 0 }}>
                <T text={identity} size={11} color="var(--accent)" mono maxLines={1} ellipsis />
              </Clickable>
            </Tooltip>
          </div>
        </>
      ) : (
        <>
          {repo.gitVersion !== null && <T text={repo.gitVersion} size={11} color="var(--muted)" mono softWrap={false} />}
          <div className="grow" />
        </>
      )}
      <Clickable pointer className="shrink0" onClick={() => (state.modal = { kind: "palette" })}>
        <div className="row" style={{ gap: 4, padding: "2px 6px", borderRadius: 4, background: alpha("var(--accent)", 0.12), border: `1px solid ${alpha("var(--accent)", 0.3)}` }}>
          <span style={{ fontFamily: "var(--mono)", fontSize: ts(10), fontWeight: 700, lineHeight: 1, color: "var(--accent)" }}>⌘K</span>
          <span style={{ fontSize: ts(10.5), lineHeight: 1, color: alpha("var(--text)", 0.85) }}>commands</span>
        </div>
      </Clickable>
    </div>
  );
}
