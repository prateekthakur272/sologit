import { useState } from "react";
import { AppMenus } from "@/features/menu/menus";
import { Tooltip } from "@/shared/components/Tooltip";
import { Btn, IconBtn } from "@/shared/components/buttons";
import {
  Caption,
  clip,
  DropButton,
  Empty,
  FilterField,
  GroupLabel,
  line,
  list,
  SidePane,
} from "@/shared/components/dropdown";
import { useHover } from "@/shared/components/modifiers";
import type { RepoRef } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

/** "Current Repository" button + searchable side pane. */
export function RepoDropdown({ state, repo }: { state: AppState; repo: RepoController }) {
  const [open, setOpen] = useState(false);
  const name = repo.snapshot?.info.name ?? state.activeRepo?.name ?? "Select Repository";
  const close = () => setOpen(false);
  return (
    <>
      <DropButton icon={Ic.folder} iconTint="var(--accent)" top={<Caption text="Current Repository" />} name={name} onClick={() => setOpen(true)} />
      <SidePane open={open} title="Repositories" onClose={close}>
        <RepoPopover state={state} repo={repo} onClose={close} />
      </SidePane>
    </>
  );
}

function RepoPopover({ state, repo, onClose }: { state: AppState; repo: RepoController; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = state.repositories.filter((r) => !q || r.name.toLowerCase().includes(q) || r.path.toLowerCase().includes(q));

  const byProfile = new Map<string, RepoRef[]>();
  const unassigned: RepoRef[] = [];
  for (const r of filtered) {
    const pid = state.profileIdForRepo(r.path);
    if (pid !== null && state.profiles.some((x) => x.id === pid)) byProfile.set(pid, [...(byProfile.get(pid) ?? []), r]);
    else unassigned.push(r);
  }

  const row = (r: RepoRef) => <RepoRow key={r.path} r={r} state={state} active={r.path === repo.activePath} onClose={onClose} />;

  return (
    <>
      <div className="shrink0" style={{ padding: "10px 12px" }}>
        <FilterField value={query} onChange={setQuery} placeholder="Filter repositories…" />
      </div>
      {line}
      <div className="grow" style={list}>
        {filtered.length === 0 ? (
          <Empty text="No matching repositories." />
        ) : state.profiles.length === 0 ? (
          filtered.map(row)
        ) : (
          <>
            {state.profiles.map((prof) => {
              const repos = byProfile.get(prof.id);
              return repos?.length ? (
                <div key={prof.id}>
                  <GroupLabel text={prof.label.toUpperCase()} />
                  {repos.map(row)}
                </div>
              ) : null;
            })}
            {unassigned.length > 0 && (
              <>
                <GroupLabel text="UNASSIGNED" />
                {unassigned.map(row)}
              </>
            )}
          </>
        )}
      </div>
      {line}
      <div className="row shrink0" style={{ padding: 10, gap: 6, flexWrap: "wrap" }}>
        <Btn label="Open…" icon={Ic.folderOpen} onClick={() => (onClose(), void AppMenus.openRepo(state))} />
        <Btn label="Init" icon={Ic.newFolder} onClick={() => (onClose(), void AppMenus.initRepo(state, repo))} />
        <Btn label="Clone…" icon={Ic.download} onClick={() => (onClose(), AppMenus.cloneRepo(state, repo))} />
      </div>
    </>
  );
}

function RepoRow({ r, state, active, onClose }: { r: RepoRef; state: AppState; active: boolean; onClose: () => void }) {
  const [hov, bind] = useHover();
  return (
    <div
      {...bind}
      className="row"
      onClick={() => {
        onClose();
        state.selectRepository(r.path);
      }}
      style={{ padding: "7px 12px", gap: 8, cursor: "pointer", background: active ? "var(--selected)" : hov ? "var(--hover)" : "transparent" }}
    >
      <Ico icon={Ic.folder} size={14} tint={active ? "var(--accent)" : "var(--muted)"} />
      <div className="col grow">
        <span style={{ ...clip, fontSize: ts(12.5), fontWeight: active ? 600 : 500 }}>{r.name}</span>
        <span style={{ ...clip, fontSize: ts(10.5), color: "var(--muted)" }}>{r.path}</span>
      </div>
      {hov ? (
        <div className="row shrink0" style={{ gap: 1 }}>
          <Tooltip message={Platform.isMac ? "Reveal in Finder" : "Show in File Manager"}>
            <IconBtn icon={Ic.reveal} size={13} color="var(--muted)" onClick={() => (onClose(), void Platform.reveal(r.path))} />
          </Tooltip>
          <Tooltip message="Remove from SoloGit">
            <IconBtn
              icon={Ic.delete}
              size={13}
              color="var(--err)"
              onClick={() => {
                onClose();
                state.modal = {
                  kind: "confirm",
                  title: "Remove Repository",
                  message: `Remove "${r.name}" from SoloGit? Files on disk will not be deleted.`,
                  confirm: "Remove",
                  onOk: () => {
                    state.removeRepository(r.path);
                    state.showToast(`Removed ${r.name}`);
                  },
                };
              }}
            />
          </Tooltip>
        </div>
      ) : (
        active && <Ico icon={Ic.check} size={14} tint="var(--accent)" />
      )}
    </div>
  );
}
