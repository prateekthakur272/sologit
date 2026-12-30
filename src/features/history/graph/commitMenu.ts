import type { GraphRowDto } from "@/ipc/git";
import { menuDivider, type MenuItem } from "@/shared/components/contextMenu";
import { Platform } from "@/shared/lib/platform";
import { Ic } from "@/shared/theme/icons";
import type { CommitGraphViewProps } from "./types";

/** The context menu of one commit; entries follow the callbacks provided. */
export function commitMenu(row: GraphRowDto, a: CommitGraphViewProps): MenuItem[] {
  const c = row.commit;
  const { onCherryPick, onRevert, onCreateTag, onRebaseOnto, onTimeTravel, onBranchFromCommit, onResetToCommit } = a;
  const time: MenuItem[] = [];
  if (onTimeTravel) time.push({ label: "Detach HEAD Here", icon: Ic.history, action: () => onTimeTravel(c.id, "detach") });
  if (onBranchFromCommit) time.push({ label: "Branch from Here…", icon: Ic.branch, action: () => onBranchFromCommit(c.id) });
  if (onTimeTravel) time.push({ label: "Keep Reset Here", icon: Ic.history, action: () => onTimeTravel(c.id, "keep") });
  if (onResetToCommit) {
    if (onTimeTravel || onBranchFromCommit) time.push(menuDivider);
    time.push(
      { label: "Reset Branch (Soft)", icon: Ic.history, action: () => onResetToCommit(c.id, "soft") },
      { label: "Reset Branch (Mixed)", icon: Ic.history, action: () => onResetToCommit(c.id, "mixed") },
      { label: "Reset Branch (Hard)…", icon: Ic.warning, danger: true, action: () => onResetToCommit(c.id, "hard") },
    );
  }
  return [
    { label: "Copy Commit SHA", icon: Ic.copy, action: () => void Platform.copy(c.id) },
    { label: `Copy Short SHA (${c.shortId})`, icon: Ic.code, action: () => void Platform.copy(c.shortId) },
    { label: "Copy Commit Message", icon: Ic.edit, action: () => void Platform.copy(c.subject) },
    ...(onCherryPick || onRevert ? [menuDivider] : []),
    ...(onCherryPick ? [{ label: "Cherry-pick Commit", icon: Ic.commit, action: () => onCherryPick(c.id) }] : []),
    ...(onRevert ? [{ label: "Revert Commit", icon: Ic.history, action: () => onRevert(c.id) }] : []),
    ...(onCreateTag ? [{ label: "Create Tag Here…", icon: Ic.tag, action: () => onCreateTag(c.id) }] : []),
    ...(onRebaseOnto ? [{ label: "Rebase Current Branch Here", icon: Ic.branch, action: () => onRebaseOnto(c.id) }] : []),
    ...(time.length ? [menuDivider, { label: "Time Travel", icon: Ic.history, submenu: time }] : []),
  ];
}
