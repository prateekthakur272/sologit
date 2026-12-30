import { useState } from "react";
import { AppMenus } from "@/features/menu/menus";
import { Tooltip } from "@/shared/components/Tooltip";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { menuDivider, type MenuItem, showContextMenu } from "@/shared/components/contextMenu";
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
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { MergeBranchPicker } from "./MergeBranchPicker";
import { confirmDelete, confirmMerge } from "./branchActions";

/** "Current Branch" button + searchable side pane. */
export function BranchDropdown({ state, repo }: { state: AppState; repo: RepoController }) {
  const [open, setOpen] = useState(false);
  const snap = repo.snapshot;
  if (!snap) return null;
  const { info, ahead, behind } = snap;
  const close = () => setOpen(false);
  return (
    <>
      <DropButton
        icon={info.isWorktree ? Ic.folderOpen : Ic.branch}
        iconTint={info.isDetached ? "var(--warn)" : "var(--accent)"}
        top={
          <div className="row" style={{ gap: 5, maxWidth: "100%" }}>
            <Caption text={info.isDetached ? "Detached HEAD" : "Current Branch"} color={info.isDetached ? "var(--warn)" : "var(--muted)"} />
            {(ahead > 0 || behind > 0) && (
              <span className="shrink0" style={{ fontFamily: "var(--mono)", fontSize: ts(9.5), lineHeight: 1, color: "var(--muted)", whiteSpace: "nowrap" }}>
                ↑{ahead} ↓{behind}
              </span>
            )}
          </div>
        }
        name={info.headName}
        onClick={() => setOpen(true)}
      />
      <SidePane open={open} title="Branches" onClose={close}>
        <BranchPopover state={state} repo={repo} onClose={close} />
      </SidePane>
    </>
  );
}

function BranchPopover({ state, repo, onClose }: { state: AppState; repo: RepoController; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [mergeOpen, setMergeOpen] = useState(false);
  const info = repo.snapshot?.info;
  const currentName = info?.headName ?? "HEAD";
  const q = query.trim().toLowerCase();
  const matches = (name: string) => !q || name.toLowerCase().includes(q);
  const branches = repo.snapshot?.branches ?? [];
  const allLocal = branches.filter((b) => !b.isRemote);
  const def = allLocal.find((b) => b.name === "main" || b.name === "master" || b.name === "develop");
  const shownDefault = def && matches(def.name) ? def : undefined;
  const local = allLocal.filter((b) => b.name !== shownDefault?.name && matches(b.name));
  const remote = branches.filter((b) => b.isRemote && matches(b.name));

  const row = (name: string, isCurrent: boolean, isRemote: boolean) => (
    <BranchRow key={`${isRemote}:${name}`} state={state} repo={repo} name={name} isCurrent={isCurrent} isRemote={isRemote} currentName={currentName} onClose={onClose} />
  );

  return (
    <>
      <div className="row shrink0" style={{ padding: "10px 12px", gap: 6 }}>
        <div className="grow">
          <FilterField value={query} onChange={setQuery} placeholder="Filter branches…" />
        </div>
        <Btn label="New Branch" icon={Ic.add} primary onClick={() => (onClose(), AppMenus.newBranch(state, repo))} />
      </div>
      {line}
      <div className="grow" style={list}>
        {!shownDefault && local.length === 0 && remote.length === 0 ? (
          <Empty text="No matching branches." />
        ) : (
          <>
            {shownDefault && (
              <>
                <GroupLabel text="DEFAULT BRANCH" />
                {row(shownDefault.name, shownDefault.isCurrent, false)}
              </>
            )}
            {local.length > 0 && (
              <>
                <GroupLabel text={`RECENT BRANCHES (${local.length})`} />
                {local.map((b) => row(b.name, b.isCurrent, false))}
              </>
            )}
            {remote.length > 0 && (
              <>
                <GroupLabel text={`OTHER BRANCHES (${remote.length})`} />
                {remote.map((b) => row(b.name, false, true))}
              </>
            )}
          </>
        )}
      </div>
      {info && (
        <>
          {line}
          <div className="col shrink0" style={{ padding: 10, gap: 6 }}>
            <Btn label={`Choose a branch to merge into ${info.headName}`} icon={Ic.branch} onClick={() => setMergeOpen(true)} />
            <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
              <Btn
                label="Copy Branch"
                icon={Ic.copy}
                onClick={() => {
                  onClose();
                  void Platform.copy(info.headName);
                  state.showToast(`Copied "${info.headName}"`);
                }}
              />
              <Btn label="Add Worktree…" icon={Ic.folderOpen} onClick={() => (onClose(), AppMenus.addWorktree(state, repo))} />
            </div>
          </div>
          <SidePane open={mergeOpen} title={`Merge into ${info.headName}`} leftOffset={360} width={340} onClose={() => setMergeOpen(false)}>
            <MergeBranchPicker
              state={state}
              repo={repo}
              currentBranch={info.headName}
              onClose={() => {
                setMergeOpen(false);
                onClose();
              }}
            />
          </SidePane>
        </>
      )}
    </>
  );
}

function BranchRow({ state, repo, name, isCurrent, isRemote, currentName, onClose }: {
  state: AppState;
  repo: RepoController;
  name: string;
  isCurrent: boolean;
  isRemote: boolean;
  currentName: string;
  onClose: () => void;
}) {
  const [hov, bind] = useHover();
  const merge = () => {
    onClose();
    confirmMerge(state, repo, name, currentName);
  };
  const remove = () => {
    onClose();
    confirmDelete(state, repo, name);
  };

  const menu = (): MenuItem[] => [
    ...(!isCurrent && !isRemote ? [{ label: `Switch to "${name}"`, icon: Ic.branch, action: () => (onClose(), void repo.switchBranch(name)) }] : []),
    ...(!isRemote ? [{ label: "Rename Branch…", icon: Ic.rename, action: () => (onClose(), AppMenus.renameBranch(state, repo, { branch: name })) }] : []),
    ...(!isCurrent
      ? [
          { label: `Merge into "${currentName}"`, icon: Ic.commit, action: merge },
          {
            label: `Squash Merge into "${currentName}"`,
            icon: Ic.compare,
            action: () => {
              onClose();
              void repo.mergeSquash(name).then((msg) => {
                if (msg !== null) state.showToast(`Squash-merged "${name}" into staging`);
                else if (repo.error !== null) state.showToast(repo.error);
              });
            },
          },
          {
            label: `Rebase "${currentName}" onto "${name}"`,
            icon: Ic.history,
            action: () => {
              onClose();
              state.modal = {
                kind: "confirm",
                title: "Rebase Branch",
                message: `Rebase "${currentName}" onto "${name}"? This rewrites commits on "${currentName}".`,
                confirm: "Rebase",
                onOk: () =>
                  void repo.startRebase(name).then((msg) => {
                    if (msg !== null) state.showToast(`Rebased "${currentName}" onto "${name}"`);
                    else if (repo.conflictedFiles.length) {
                      state.showToast(`Rebase paused with ${repo.conflictedFiles.length} conflict(s)`, {
                        actions: [{ label: "Resolve Conflicts", onTap: () => repo.setCenterTab("Conflicts") }],
                      });
                    } else if (repo.error !== null) state.showToast(repo.error);
                  }),
              };
            },
          },
        ]
      : []),
    {
      label: "Copy Branch Name",
      icon: Ic.copy,
      action: () => {
        void Platform.copy(name);
        state.showToast(`Copied "${name}"`);
      },
    },
    ...(!isCurrent && !isRemote ? [menuDivider, { label: "Delete Branch…", icon: Ic.delete, danger: true, action: remove }] : []),
  ];

  return (
    <div
      {...bind}
      className="row"
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        showContextMenu(menu(), { x: e.clientX, y: e.clientY });
      }}
      onClick={() => {
        onClose();
        if (!isCurrent && !isRemote) void repo.switchBranch(name);
      }}
      style={{ height: 32, flex: "none", padding: "0 12px", gap: 7, cursor: "pointer", background: isCurrent ? "var(--selected)" : hov ? "var(--hover)" : "transparent" }}
    >
      <Ico icon={isRemote ? Ic.remote : Ic.branch} size={13} tint={isCurrent ? "var(--accent)" : "var(--muted)"} />
      <span
        className="grow"
        style={{ ...clip, fontFamily: "var(--mono)", fontSize: ts(12), fontWeight: isCurrent ? 600 : 400, color: !isCurrent && isRemote ? "var(--muted)" : "var(--text)" }}
      >
        {name}
      </span>
      {hov && !isCurrent && !isRemote ? (
        <div className="row shrink0" style={{ gap: 1 }}>
          <Tooltip message={`Merge into ${currentName}`}>
            <IconBtn icon={Ic.commit} size={13} color="var(--accent)" onClick={merge} />
          </Tooltip>
          <Tooltip message="Delete branch">
            <IconBtn icon={Ic.delete} size={13} color="var(--err)" onClick={remove} />
          </Tooltip>
        </div>
      ) : (
        isCurrent && <Ico icon={Ic.check} size={14} tint="var(--accent)" />
      )}
    </div>
  );
}
