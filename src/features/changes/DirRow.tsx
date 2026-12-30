import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { Chevron } from "@/shared/components/layout";
import { HoverRow } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha } from "@/shared/theme/theme";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./DirRow.module.css";

export function DirRow({
  name,
  count,
  depth,
  open,
  staged,
  onToggle,
  onAction,
}: {
  name: string;
  count: number;
  depth: number;
  open: boolean;
  staged: boolean;
  onToggle: () => void;
  onAction: (() => void) | null;
}) {
  return (
    <HoverRow onClick={onToggle} className={cx("row", styles.row)} style={cssVars({ "--indent": `${10 + depth * 14}px` })}>
      {(hov) => (
        <>
          <Chevron open={open} />
          <Ico icon={open ? Ic.folderOpen : Ic.folder} size={14} tint={alpha("var(--accent)", 0.85)} />
          <div className="grow">
            <T text={name} size={12} weight={600} maxLines={1} ellipsis />
          </div>
          <T text={count} size={10.5} color="var(--muted)" mono softWrap={false} />
          <div className={cx("shrink0", styles.action)}>
            {hov && onAction && (
              <Tooltip message={staged ? "Unstage folder" : "Stage folder"}>
                <IconBtn icon={staged ? Ic.dash : Ic.add} size={13} color={staged ? "var(--warn)" : "var(--ok)"} onClick={onAction} />
              </Tooltip>
            )}
          </div>
        </>
      )}
    </HoverRow>
  );
}
