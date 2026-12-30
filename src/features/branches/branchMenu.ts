import { confirmRebaseOnto, promptRenameBranch, squashMerge } from "@/features/actions/branches";
import { copyWithToast } from "@/features/actions/clipboard";
import { menuDivider, type MenuItem } from "@/shared/components/contextMenu";
import { Ic } from "@/shared/theme/icons";
import { useRepoStore } from "@/state/repoStore";

interface BranchMenuContext {
  name: string;
  isCurrent: boolean;
  isRemote: boolean;
  currentName: string;
  onClose: () => void;
  merge: () => void;
  remove: () => void;
}

/** The context menu of one branch row. */
export function branchMenu({ name, isCurrent, isRemote, currentName, onClose, merge, remove }: BranchMenuContext): MenuItem[] {
  return [
    ...(!isCurrent && !isRemote
      ? [{ label: `Switch to "${name}"`, icon: Ic.branch, action: () => (onClose(), void useRepoStore.getState().switchBranch(name)) }]
      : []),
    ...(!isRemote ? [{ label: "Rename Branch…", icon: Ic.rename, action: () => (onClose(), promptRenameBranch(name)) }] : []),
    ...(!isCurrent
      ? [
          { label: `Merge into "${currentName}"`, icon: Ic.commit, action: merge },
          {
            label: `Squash Merge into "${currentName}"`,
            icon: Ic.compare,
            action: () => (onClose(), void squashMerge(name)),
          },
          {
            label: `Rebase "${currentName}" onto "${name}"`,
            icon: Ic.history,
            action: () => (onClose(), confirmRebaseOnto(name, { current: currentName })),
          },
        ]
      : []),
    { label: "Copy Branch Name", icon: Ic.copy, action: () => copyWithToast(name) },
    ...(!isCurrent && !isRemote ? [menuDivider, { label: "Delete Branch…", icon: Ic.delete, danger: true, action: remove }] : []),
  ];
}
