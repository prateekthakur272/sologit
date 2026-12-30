import { useState } from "react";
import { promptNewBranch } from "@/features/actions/branches";
import { copyWithToast } from "@/features/actions/clipboard";
import { promptAddWorktree } from "@/features/actions/worktrees";
import { Btn } from "@/shared/components/buttons";
import { Empty, FilterField, GroupLabel, list, SidePane } from "@/shared/components/dropdown";
import { Divider } from "@/shared/components/surfaces";
import { Ic } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { BranchRow } from "./BranchRow";
import { MergeBranchPicker } from "./MergeBranchPicker";
import { cx } from "@/shared/lib/css";
import styles from "./BranchPopover.module.css";

/** The branch list of the side pane, with merge and new-branch actions. */
export function BranchPopover({ onClose }: { onClose: () => void }) {
  const state = useAppState();
  const repo = useRepo();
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
    <BranchRow
      key={`${isRemote}:${name}`}
      name={name}
      isCurrent={isCurrent}
      isRemote={isRemote}
      currentName={currentName}
      onClose={onClose}
    />
  );

  return (
    <>
      <div className={cx("row shrink0", styles.toolbar)}>
        <div className="grow">
          <FilterField value={query} onChange={setQuery} placeholder="Filter branches…" />
        </div>
        <Btn label="New Branch" icon={Ic.add} primary onClick={() => (onClose(), promptNewBranch(state, repo))} />
      </div>
      <Divider />
      <div className={cx("grow", list)}>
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
          <Divider />
          <div className={cx("col shrink0", styles.footer)}>
            <Btn label={`Choose a branch to merge into ${info.headName}`} icon={Ic.branch} onClick={() => setMergeOpen(true)} />
            <div className={cx("row", styles.footerRow)}>
              <Btn
                label="Copy Branch"
                icon={Ic.copy}
                onClick={() => {
                  onClose();
                  copyWithToast(state, info.headName);
                }}
              />
              <Btn label="Add Worktree…" icon={Ic.folderOpen} onClick={() => (onClose(), promptAddWorktree(state, repo))} />
            </div>
          </div>
          <SidePane open={mergeOpen} title={`Merge into ${info.headName}`} leftOffset={360} width={340} onClose={() => setMergeOpen(false)}>
            <MergeBranchPicker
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
