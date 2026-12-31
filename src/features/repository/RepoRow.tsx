import { confirmRemoveRepository } from "@/features/actions/repository";
import type { RepoSummaryDto } from "@/ipc/git";
import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { clip } from "@/shared/components/dropdown";
import { HoverRow } from "@/shared/components/surfaces";
import { cx } from "@/shared/lib/css";
import type { RepoRef } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppStore } from "@/state/appStore";
import styles from "./RepoRow.module.css";

export function RepoRow({ r, active, summary, onClose }: { r: RepoRef; active: boolean; summary?: RepoSummaryDto; onClose: () => void }) {
  const selectRepository = useAppStore((s) => s.selectRepository);
  const changed = summary ? summary.staged + summary.unstaged : 0;

  return (
    <HoverRow
      selected={active}
      onClick={() => {
        onClose();
        selectRepository(r.path);
      }}
      className={cx("row", styles.row)}
    >
      {(hov) => (
        <>
          <Ico icon={Ic.folder} size={14} tint={summary?.missing ? "var(--warn)" : active ? "var(--primary)" : "var(--muted)"} />
          <div className={cx("col grow", styles.body)}>
            <div className={cx("row", styles.titleRow)}>
              <span className={cx(clip, styles.name, active && styles.active)}>{r.name}</span>
              {summary?.missing ? (
                <span className={styles.warnBadge}>Missing</span>
              ) : (
                summary && (
                  <div className={cx("row shrink0", styles.stats)}>
                    {summary.branch && (
                      <span className={styles.branch}>{summary.branch === "(detached)" ? "detached" : summary.branch}</span>
                    )}
                    {summary.ahead > 0 && <span className={styles.ahead}>↑{summary.ahead}</span>}
                    {summary.behind > 0 && <span className={styles.behind}>↓{summary.behind}</span>}
                    {changed > 0 ? (
                      <span className={styles.dirty} title={`${summary.staged} staged · ${summary.unstaged} unstaged`}>
                        ● {changed}
                      </span>
                    ) : (
                      <span className={styles.clean}>Clean</span>
                    )}
                  </div>
                )
              )}
            </div>
            <span className={cx(clip, styles.path)}>{r.path}</span>
          </div>
          {hov ? (
            <div className={cx("row shrink0", styles.actions)}>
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
                    confirmRemoveRepository(r);
                  }}
                />
              </Tooltip>
            </div>
          ) : (
            active && <Ico icon={Ic.check} size={14} tint="var(--primary)" />
          )}
        </>
      )}
    </HoverRow>
  );
}
