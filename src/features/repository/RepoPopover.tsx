import { useState } from "react";
import { initRepository, openRepository, promptCloneRepository } from "@/features/actions/repository";
import { Btn } from "@/shared/components/buttons";
import { Empty, FilterField, GroupLabel, list } from "@/shared/components/dropdown";
import { Divider } from "@/shared/components/surfaces";
import { cx } from "@/shared/lib/css";
import type { RepoRef } from "@/shared/lib/model";
import { Ic } from "@/shared/theme/icons";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { RepoRow } from "./RepoRow";
import styles from "./RepoPopover.module.css";

/** Repositories grouped by profile, with open / init / clone. */
export function RepoPopover({ onClose }: { onClose: () => void }) {
  const repositories = useAppStore((s) => s.repositories);
  const profiles = useAppStore((s) => s.profiles);
  const repoProfiles = useAppStore((s) => s.repoProfiles);
  const activePath = useRepoStore((s) => s.activePath);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = repositories.filter((r) => !q || r.name.toLowerCase().includes(q) || r.path.toLowerCase().includes(q));

  const byProfile = new Map<string, RepoRef[]>();
  const unassigned: RepoRef[] = [];
  for (const r of filtered) {
    const pid = repoProfiles[r.path] ?? null;
    if (pid !== null && profiles.some((x) => x.id === pid)) byProfile.set(pid, [...(byProfile.get(pid) ?? []), r]);
    else unassigned.push(r);
  }

  const row = (r: RepoRef) => <RepoRow key={r.path} r={r} active={r.path === activePath} onClose={onClose} />;

  return (
    <>
      <div className={cx("shrink0", styles.filter)}>
        <FilterField value={query} onChange={setQuery} placeholder="Filter repositories…" />
      </div>
      <Divider />
      <div className={cx("grow", list)}>
        {filtered.length === 0 ? (
          <Empty text="No matching repositories." />
        ) : profiles.length === 0 ? (
          filtered.map(row)
        ) : (
          <>
            {profiles.map((prof) => {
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
        <Btn label="Open…" icon={Ic.folderOpen} onClick={() => (onClose(), void openRepository())} />
        <Btn label="Init" icon={Ic.newFolder} onClick={() => (onClose(), void initRepository())} />
        <Btn label="Clone…" icon={Ic.download} onClick={() => (onClose(), promptCloneRepository())} />
      </div>
    </>
  );
}
