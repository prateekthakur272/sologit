import { useState } from "react";
import { confirmMergeBranch } from "@/features/actions/branches";
import { Empty, FilterField, GroupLabel, list } from "@/shared/components/dropdown";
import { Divider } from "@/shared/components/surfaces";
import { useAppState, useRepo } from "@/state/context";
import { MergeRow } from "./MergeRow";
import { cx } from "@/shared/lib/css";
import styles from "./MergeBranchPicker.module.css";

export function MergeBranchPicker({ currentBranch, onClose }: { currentBranch: string; onClose: () => void }) {
  const state = useAppState();
  const repo = useRepo();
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
        confirmMergeBranch(state, repo, name, currentBranch);
      }}
    />
  );

  return (
    <>
      <div className={cx("shrink0", styles.filter)}>
        <FilterField value={query} onChange={setQuery} placeholder="Filter branch to merge…" />
      </div>
      <Divider />
      <div className={cx("grow", list)}>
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
