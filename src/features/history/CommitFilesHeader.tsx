/** Which commit the file list belongs to, with its signature status and a filter. */
import type { GraphRowDto, SignatureInfoDto } from "@/ipc/git";
import { IconBtn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { SectionLabel } from "@/shared/components/text";
import { Ic } from "@/shared/theme/icons";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./CommitFilesHeader.module.css";

export function CommitFilesHeader({
  commit,
  fileCount,
  signature,
  query,
  onQuery,
}: {
  commit?: GraphRowDto["commit"];
  fileCount: number;
  signature: SignatureInfoDto | null;
  query: string;
  onQuery: (v: string) => void;
}) {
  const sigColor = signature?.status === "Good" ? "var(--ok)" : signature?.status === "Bad" ? "var(--err)" : "var(--muted)";
  return (
    <div className={cx("col shrink0", styles.header)}>
      <div className={cx("row", styles.titleRow)}>
        <SectionLabel text={`FILES (${fileCount})`} />
        {commit && <span className={styles.commitId}>{commit.shortId}</span>}
        <div className="grow" />
        {signature && (
          <span className={styles.signature} style={cssVars({ "--signature": sigColor })}>
            {signature.status}
          </span>
        )}
      </div>
      {commit && <span className={styles.subject}>{commit.subject || "(no message)"}</span>}
      <div className={cx("row", styles.filterRow)}>
        <div className="grow">
          <Field value={query} onChange={onQuery} placeholder="Filter files…" />
        </div>
        {query && <IconBtn icon={Ic.close} size={13} onClick={() => onQuery("")} />}
      </div>
    </div>
  );
}
