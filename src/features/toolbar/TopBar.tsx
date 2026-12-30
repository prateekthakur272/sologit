import { BranchDropdown } from "@/features/branches/BranchDropdown";
import { AppMenus } from "@/features/menu/menus";
import { RepoDropdown } from "@/features/repository/RepoDropdown";
import { Btn } from "@/shared/components/buttons";
import { Clickable } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { SyncButton } from "./SyncButton";

const Divider = () => <div className="shrink0" style={{ width: 1, height: 48, background: "var(--border)" }} />;

export function TopBar({ state, repo }: { state: AppState; repo: RepoController }) {
  const info = repo.snapshot?.info;
  return (
    <div className="row shrink0" style={{ height: 48, background: "var(--panel)", boxShadow: "inset 0 -1px 0 var(--border)" }}>
      <div className="shrink0" style={{ width: 12 }} />
      <div className="row shrink0" style={{ width: 26, height: 26, justifyContent: "center", borderRadius: 6, background: alpha("var(--accent)", 0.14), border: `1px solid ${alpha("var(--accent)", 0.3)}` }}>
        <Ico icon={Ic.logo} tint="var(--accent)" size={16} />
      </div>
      <div className="shrink0" style={{ marginLeft: 8, marginRight: 12 }}>
        <T text={AppConfig.NAME} weight={700} size={14} softWrap={false} />
      </div>
      {info ? (
        <>
          <Divider />
          <div className="row grow">
            <RepoDropdown state={state} repo={repo} />
            <Divider />
            <BranchDropdown state={state} repo={repo} />
            <Divider />
            <SyncButton state={state} repo={repo} />
            <Divider />
            {repo.conflictedFiles.length > 0 && (
              <Clickable pointer className="shrink0" style={{ marginLeft: 10 }} onClick={() => repo.setCenterTab(repo.centerTab === "Conflicts" ? "Changes" : "Conflicts")}>
                <div className="row" style={{ gap: 4, padding: "4px 8px", borderRadius: 5, background: alpha("var(--err)", 0.16), border: `1px solid ${alpha("var(--err)", 0.45)}` }}>
                  <Ico icon={Ic.warning} size={13} tint="var(--err)" />
                  <span style={{ fontSize: ts(11), fontWeight: 600, lineHeight: 1, color: "var(--err)", whiteSpace: "nowrap" }}>Conflicts ({repo.conflictedFiles.length})</span>
                </div>
              </Clickable>
            )}
          </div>
        </>
      ) : (
        <div className="grow" />
      )}
      {(repo.loading || repo.mutating) && (
        <div className="shrink0" style={{ marginRight: 10, maxWidth: 240 }}>
          <T text={repo.remoteStatus ?? (repo.loading ? "refreshing…" : "working…")} size={11} color="var(--accent)" maxLines={1} ellipsis />
        </div>
      )}
      {!info && <Btn label="Open Repo" icon={Ic.folderOpen} onClick={() => void AppMenus.openRepo(state)} />}
      <div className="shrink0" style={{ width: 12 }} />
    </div>
  );
}
