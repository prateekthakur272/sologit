import { useState } from "react";
import { openCommitOnGitHub } from "@/features/actions/github";
import { cherryPick, revertCommit } from "@/features/actions/history";
import { Tooltip } from "@/shared/components/Tooltip";
import { Btn } from "@/shared/components/buttons";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Ic } from "@/shared/theme/icons";
import { useDiffStore } from "@/state/diffStore";
import { useGitHubStore } from "@/state/githubStore";
import { useRepoStore } from "@/state/repoStore";
import { CommitFileRow } from "./CommitFileRow";
import { CommitFilesHeader } from "./CommitFilesHeader";
import styles from "./CommitFilesPanel.module.css";

export function CommitFilesPanel() {
  const cid = useDiffStore((s) => s.selectedCommitId);
  const commitFiles = useDiffStore((s) => s.commitFiles);
  const selectedCommitFilePath = useDiffStore((s) => s.selectedCommitFilePath);
  const signature = useDiffStore((s) => s.selectedCommitSignature);
  const commit = useRepoStore((s) => (cid === null ? undefined : s.graph?.rows.find((r) => r.commit.id === cid)?.commit));
  const hasGitHubRemote = useGitHubStore((s) => s.activeRemote !== null);
  const selectCommitFile = useRepoStore((s) => s.selectCommitFile);
  const [query, setQuery] = useState("");
  if (cid === null) return null;
  const q = query.trim().toLowerCase();
  const files = q ? commitFiles.filter((f) => f.path.toLowerCase().includes(q) || f.status.toLowerCase().includes(q)) : commitFiles;
  return (
    <div className={cx("col fill", styles.panel)}>
      <CommitFilesHeader commit={commit} fileCount={commitFiles.length} signature={signature} query={query} onQuery={setQuery} />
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
                    selected={f.path === selectedCommitFilePath}
                    onClick={() => void selectCommitFile(f.path)}
                  />
                </div>
              </Tooltip>
            ))}
          </div>
        )}
      </div>
      <div className={cx("row shrink0", styles.actions)}>
        <Btn label="Cherry-pick" icon={Ic.commit} onClick={() => void cherryPick(cid)} />
        <Btn label="Revert" icon={Ic.history} onClick={() => void revertCommit(cid)} />
        {hasGitHubRemote && <Btn label="GitHub" icon={Ic.open} onClick={() => openCommitOnGitHub(cid)} />}
      </div>
    </div>
  );
}
