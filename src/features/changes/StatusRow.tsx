import type { StatusEntryDto } from "@/ipc/git";
import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { menuDivider, type MenuItem, showContextMenu } from "@/shared/components/contextMenu";
import { HoverRow } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { joinPath } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { Ic } from "@/shared/theme/icons";
import { alpha, gitStatusColor } from "@/shared/theme/theme";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./StatusRow.module.css";

export function StatusRow({
  entry,
  label,
  depth,
  repoWorkdir,
  code,
  staged,
  selected,
  onTap,
  onToggle,
  onDiscard,
  onUntrackAndIgnore,
  onPurgeFromHistory,
}: {
  entry: StatusEntryDto;
  label: string;
  depth: number;
  repoWorkdir: string | null;
  code: string;
  staged: boolean;
  selected: boolean;
  onTap: () => void;
  onToggle: (() => void) | null;
  onDiscard: (() => void) | null;
  onUntrackAndIgnore: (() => void) | null;
  onPurgeFromHistory: (() => void) | null;
}) {
  const badge = gitStatusColor(code);

  const menu = (): MenuItem[] => [
    ...(onToggle ? [{ label: staged ? "Unstage File" : "Stage File", icon: staged ? Ic.dash : Ic.add, action: onToggle }] : []),
    ...(onDiscard ? [{ label: "Discard Changes", icon: Ic.delete, danger: true, action: onDiscard }] : []),
    menuDivider,
    { label: "Copy Relative Path", icon: Ic.copy, action: () => void Platform.copy(entry.path) },
    ...(repoWorkdir !== null
      ? [{ label: Platform.revealLabel, icon: Ic.reveal, action: () => void Platform.reveal(joinPath(repoWorkdir, entry.path)) }]
      : []),
    ...(onUntrackAndIgnore || onPurgeFromHistory ? [menuDivider] : []),
    ...(onUntrackAndIgnore ? [{ label: "Untrack & Add to .gitignore", icon: Ic.cancel, action: onUntrackAndIgnore }] : []),
    ...(onPurgeFromHistory ? [{ label: "Purge from History…", icon: Ic.warning, danger: true, action: onPurgeFromHistory }] : []),
  ];

  return (
    <HoverRow
      selected={selected}
      aria-selected={selected}
      onClick={onTap}
      onContextMenu={(e) => {
        e.preventDefault();
        showContextMenu(menu(), { x: e.clientX, y: e.clientY });
      }}
      className={cx("row", styles.row)}
      style={cssVars({ "--indent": `${12 + depth * 14}px` })}
    >
      <div className={cx("row shrink0", styles.badge)} style={cssVars({ "--status": badge })}>
        <span className={styles.badgeText} style={cssVars({ "--status": badge })}>
          {code}
        </span>
      </div>
      <Tooltip message={entry.path} className="grow">
        <T text={label} size={12.5} mono maxLines={1} ellipsis color={selected ? "var(--text)" : alpha("var(--text)", 0.9)} />
      </Tooltip>
      {entry.nonUtf8Path && (
        <div className={cx("shrink0", styles.nonUtf8)}>
          <T text="non-UTF8" size={9.5} color="var(--warn)" mono softWrap={false} />
        </div>
      )}
      {(onDiscard || onToggle) && (
        <div className={cx("row shrink0", styles.actions)}>
          {onDiscard && (
            <Tooltip message="Discard changes">
              <IconBtn icon={Ic.delete} size={14} color="var(--err)" onClick={onDiscard} />
            </Tooltip>
          )}
          {onToggle && (
            <Tooltip message={staged ? "Unstage file" : "Stage file"}>
              <IconBtn icon={staged ? Ic.dash : Ic.add} size={14} color={staged ? "var(--warn)" : "var(--ok)"} onClick={onToggle} />
            </Tooltip>
          )}
        </div>
      )}
    </HoverRow>
  );
}
