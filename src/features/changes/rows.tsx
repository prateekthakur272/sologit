import type { StatusEntryDto } from "@/ipc/git";
import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { menuDivider, type MenuItem, showContextMenu } from "@/shared/components/contextMenu";
import { Chevron } from "@/shared/components/layout";
import { Clickable, useHover } from "@/shared/components/modifiers";
import { SectionLabel, T } from "@/shared/components/text";
import { joinPath } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha, gitStatusColor, ts } from "@/shared/theme/theme";

/** Skips layout and paint of rows scrolled out of view. */
const lazyRow = { contentVisibility: "auto", containIntrinsicSize: "auto 32px" } as const;

export function DirRow({ name, count, depth, open, staged, onToggle, onAction }: {
  name: string;
  count: number;
  depth: number;
  open: boolean;
  staged: boolean;
  onToggle: () => void;
  onAction: (() => void) | null;
}) {
  const [hov, bind] = useHover();
  return (
    <div
      {...bind}
      className="row"
      onClick={onToggle}
      style={{ height: 32, gap: 5, padding: `0 8px 0 ${10 + depth * 14}px`, cursor: "pointer", background: hov ? "var(--hover)" : "transparent", ...lazyRow }}
    >
      <Chevron open={open} />
      <Ico icon={open ? Ic.folderOpen : Ic.folder} size={14} tint={alpha("var(--accent)", 0.85)} />
      <div className="grow">
        <T text={name} size={12} weight={600} maxLines={1} ellipsis />
      </div>
      <T text={count} size={10.5} color="var(--muted)" mono softWrap={false} />
      <div className="shrink0" style={{ width: 26, height: 26 }}>
        {hov && onAction && (
          <Tooltip message={staged ? "Unstage folder" : "Stage folder"}>
            <IconBtn icon={staged ? Ic.dash : Ic.add} size={13} color={staged ? "var(--warn)" : "var(--ok)"} onClick={onAction} />
          </Tooltip>
        )}
      </div>
    </div>
  );
}

export function SectionHeader({ label, count, actionLabel, onAction, secondaryLabel, onSecondary }: {
  label: string;
  count: number;
  actionLabel?: string | null;
  onAction?: (() => void) | null;
  secondaryLabel?: string | null;
  onSecondary?: (() => void) | null;
}) {
  const badge = label === "STAGED" ? "var(--ok)" : "var(--warn)";
  const link = (text: string, color: string, onClick: () => void) => (
    <Clickable onClick={onClick} pointer className="shrink0">
      <div style={{ padding: 2 }}>
        <T text={text} size={11} color={color} softWrap={false} />
      </div>
    </Clickable>
  );
  return (
    <div className="row" style={{ gap: 6, padding: "4px 12px" }}>
      <div className="shrink0">
        <SectionLabel text={label} />
      </div>
      <div style={{ padding: "1.5px 5px", borderRadius: 10, background: count > 0 ? alpha(badge, 0.16) : alpha("var(--border)", 0.5) }}>
        <span style={{ display: "block", fontFamily: "var(--mono)", fontSize: ts(9.5), lineHeight: 1, fontWeight: 700, color: count > 0 ? badge : "var(--muted)" }}>{count}</span>
      </div>
      <div className="grow" />
      {secondaryLabel && onSecondary && link(secondaryLabel, "var(--err)", onSecondary)}
      {actionLabel && onAction && link(actionLabel, "var(--accent)", onAction)}
    </div>
  );
}

export function StatusRow({ entry, label, depth, repoWorkdir, code, staged, selected, onTap, onToggle, onDiscard, onUntrackAndIgnore, onPurgeFromHistory }: {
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
  const [hov, bind] = useHover();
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
    <div
      {...bind}
      className="row"
      aria-selected={selected}
      onClick={onTap}
      onContextMenu={(e) => {
        e.preventDefault();
        showContextMenu(menu(), { x: e.clientX, y: e.clientY });
      }}
      style={{
        height: 32,
        gap: 8,
        padding: `0 8px 0 ${12 + depth * 14}px`,
        cursor: "pointer",
        background: selected ? "var(--selected)" : hov ? "var(--hover)" : "transparent",
        ...lazyRow,
      }}
    >
      <div className="row shrink0" style={{ width: 18, height: 18, justifyContent: "center", borderRadius: 3, background: alpha(badge, 0.18) }}>
        <span style={{ fontFamily: "var(--mono)", fontSize: ts(10.5), fontWeight: 700, color: badge, lineHeight: 1 }}>{code}</span>
      </div>
      <Tooltip message={entry.path} className="grow">
        <T text={label} size={12.5} mono maxLines={1} ellipsis color={selected ? "var(--text)" : alpha("var(--text)", 0.9)} />
      </Tooltip>
      {entry.nonUtf8Path && (
        <div className="shrink0" style={{ padding: "1px 4px", borderRadius: 3, background: alpha("var(--warn)", 0.18) }}>
          <T text="non-UTF8" size={9.5} color="var(--warn)" mono softWrap={false} />
        </div>
      )}
      {(onDiscard || onToggle) && (
        <div className="row shrink0" style={{ gap: 2 }}>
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
    </div>
  );
}
