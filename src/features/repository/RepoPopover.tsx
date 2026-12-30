import { useState } from "react";
import { initRepository, openRepository, promptCloneRepository } from "@/features/actions/repository";
import { Btn } from "@/shared/components/buttons";
import { Empty, FilterField, GroupLabel, list } from "@/shared/components/dropdown";
import { Divider } from "@/shared/components/surfaces";
import type { RepoRef } from "@/shared/lib/model";
import { Ic } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { RepoRow } from "./RepoRow";
import { cx } from "@/shared/lib/css";
import styles from "./RepoPopover.module.css";

/** Repositories grouped by profile, with open / init / clone. */
export function RepoPopover({ onClose }: { onClose: () => void }) {
  const state = useAppState();
  const repo = useRepo();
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

  const row = (r: RepoRef) => <RepoRow key={r.path} r={r} active={r.path === repo.activePath} onClose={onClose} />;

  return (
    <>
      <div className={cx("shrink0", styles.filter)}>
        <FilterField value={query} onChange={setQuery} placeholder="Filter repositories…" />
      </div>
      <Divider />
      <div className={cx("grow", list)}>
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
      <Divider />
      <div className={cx("row shrink0", styles.footer)}>
        <Btn label="Open…" icon={Ic.folderOpen} onClick={() => (onClose(), void openRepository(state))} />
        <Btn label="Init" icon={Ic.newFolder} onClick={() => (onClose(), void initRepository(state, repo))} />
        <Btn label="Clone…" icon={Ic.download} onClick={() => (onClose(), promptCloneRepository(state, repo))} />
      </div>
    </>
  );
}
