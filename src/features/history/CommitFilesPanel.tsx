import { useState } from "react";
import { cherryPick, revertCommit } from "@/features/actions/history";
import { Tooltip } from "@/shared/components/Tooltip";
import { Btn } from "@/shared/components/buttons";
import { T } from "@/shared/components/text";
import { Ic } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { CommitFileRow } from "./CommitFileRow";
import { CommitFilesHeader } from "./CommitFilesHeader";
import { cx } from "@/shared/lib/css";
import styles from "./CommitFilesPanel.module.css";

export function CommitFilesPanel() {
  const state = useAppState();
  const repo = useRepo();
  const [query, setQuery] = useState("");
  const cid = repo.selectedCommitId;
  if (cid === null) return null;
  const commit = repo.graph?.rows.find((r) => r.commit.id === cid)?.commit;
  const q = query.trim().toLowerCase();
  const files = q
    ? repo.commitFiles.filter((f) => f.path.toLowerCase().includes(q) || f.status.toLowerCase().includes(q))
    : repo.commitFiles;
  return (
    <div className={cx("col fill", styles.panel)}>
      <CommitFilesHeader
        commit={commit}
        fileCount={repo.commitFiles.length}
        signature={repo.selectedCommitSignature}
        query={query}
        onQuery={setQuery}
      />
      <div className={cx("grow", styles.files)}>
        {!files.length ? (
          <div className={styles.empty}>
            <T text={`No files match "${query}".`} color="var(--muted)" size={11.5} align="center" />
          </div>
        ) : (
          <div className={styles.list}>
            {files.map((f) => (
              <Tooltip key={f.path} message={f.path}>
                <div className={styles.tooltipTarget}>
                  <CommitFileRow
                    path={f.path}
                    status={f.status}
                    selected={f.path === repo.selectedCommitFilePath}
                    onClick={() => void repo.selectCommitFile(f.path)}
                  />
                </div>
              </Tooltip>
            ))}
          </div>
        )}
      </div>
      <div className={cx("row shrink0", styles.actions)}>
        <Btn label="Cherry-pick" icon={Ic.commit} onClick={() => void cherryPick(state, repo, cid)} />
        <Btn label="Revert" icon={Ic.history} onClick={() => void revertCommit(state, repo, cid)} />
      </div>
    </div>
  );
}
