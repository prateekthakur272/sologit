import { Fragment } from "react";
import type { WorktreeInfoDto } from "@/ipc/git";
import { Divider } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { Platform } from "@/shared/lib/platform";
import { Ic } from "@/shared/theme/icons";
import { MiniAction } from "./MiniAction";
import { WorktreeTab } from "./WorktreeTab";
import { cx } from "@/shared/lib/css";
import styles from "./WorktreeTabs.module.css";

const slashes = (p: string) => p.replace(/\\/g, "/");

/** Bar for switching between the main and linked `git worktree` lanes, plus quick actions. */
export function WorktreeTabs({
  worktrees,
  activePath,
  onSelectWorktree,
  onAddWorktree,
  onRemoveWorktree,
}: {
  worktrees: WorktreeInfoDto[];
  activePath: string | null;
  onSelectWorktree: (v: string) => void;
  onAddWorktree: () => void;
  onRemoveWorktree: (v: string) => void;
}) {
  if (worktrees.length === 0) return null;
  return (
    <div className={cx("row shrink0", styles.bar)}>
      <div className={cx("shrink0", styles.heading)}>
        <T text="WORKTREES" size={9.5} weight={700} color="var(--muted)" softWrap={false} />
      </div>
      <div className={cx("grow", styles.tabs)}>
        {worktrees.map((w, i) => (
          <Fragment key={w.path}>
            {i > 0 && <Divider vertical />}
            <WorktreeTab
              worktree={w}
              active={activePath !== null && slashes(w.path) === slashes(activePath)}
              onSelect={() => onSelectWorktree(w.path)}
              onRemove={() => onRemoveWorktree(w.path)}
            />
          </Fragment>
        ))}
      </div>
      <Divider vertical length={18} />
      <div className={cx("row shrink0", styles.actions)}>
        {activePath !== null && (
          <>
            <MiniAction icon={Ic.copy} label="Copy Path" tooltip="Copy active worktree path" onTap={() => void Platform.copy(activePath)} />
            <MiniAction
              icon={Ic.reveal}
              label={Platform.isMac ? "Finder" : "Folder"}
              tooltip={Platform.isMac ? "Reveal active worktree in Finder" : "Open active worktree folder"}
              onTap={() => void Platform.reveal(activePath)}
            />
          </>
        )}
        <MiniAction icon={Ic.add} label="Worktree" tooltip="Add linked worktree" accent onTap={onAddWorktree} />
      </div>
      {/* Drawn over the tabs, as the bar's bottom border. */}
      <div className={styles.rule} />
    </div>
  );
}
