import type { ReflogEntryDto } from "@/ipc/git";
import { Tooltip } from "@/shared/components/Tooltip";
import { useHover } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";

export interface ReflogViewProps {
  entries: ReflogEntryDto[];
  mutating: boolean;
  onTimeTravel: (entry: ReflogEntryDto, mode: string) => void;
  onInspectCommit: (commitId: string) => void;
}

/** Time-travel / reflog timeline backed by `git reflog`. */
export function ReflogView({ entries, mutating, onTimeTravel, onInspectCommit }: ReflogViewProps) {
  if (!entries.length) {
    return (
      <div className="row fill" style={{ justifyContent: "center", padding: 24 }}>
        <T text="No reflog entries yet." color="var(--muted)" size={12.5} />
      </div>
    );
  }
  return (
    <div className="scroll fill" style={{ padding: "8px 0" }}>
      {entries.map((e, i) => (
        <Entry
          key={`${e.selector}:${e.commitId}`}
          entry={e}
          isHead={i === 0}
          isFirstUndo={i === 1}
          isLast={i === entries.length - 1}
          mutating={mutating}
          onTimeTravel={onTimeTravel}
          onInspectCommit={onInspectCommit}
        />
      ))}
    </div>
  );
}

const meta = (color: string, mono?: boolean, weight?: number) =>
  ({ fontSize: ts(10.5), lineHeight: 1, color, fontWeight: weight, fontFamily: mono ? "var(--mono)" : undefined, whiteSpace: "nowrap" }) as const;

function Entry({ entry: e, isHead, isFirstUndo, isLast, mutating, onTimeTravel, onInspectCommit }: {
  entry: ReflogEntryDto;
  isHead: boolean;
  isFirstUndo: boolean;
  isLast: boolean;
  mutating: boolean;
  onTimeTravel: ReflogViewProps["onTimeTravel"];
  onInspectCommit: (commitId: string) => void;
}) {
  const [hov, bind] = useHover();
  const badge = isHead ? "var(--accent)" : "var(--ok)";
  const rail = alpha("var(--border)", 0.9);
  const travel = (mode: string) => () => onTimeTravel(e, mode);
  return (
    <div className="row" style={{ alignItems: "stretch", contentVisibility: "auto", containIntrinsicSize: "auto 108px" }}>
      {/* Vertical timeline rail and node dot. */}
      <div className="col shrink0" style={{ width: 28, alignItems: "center" }}>
        <div className="shrink0" style={{ width: 1.5, height: 12, background: isHead ? "transparent" : rail }} />
        <div
          className="shrink0"
          style={{ width: 10, height: 10, borderRadius: "50%", background: isHead ? "var(--accent)" : "var(--bg)", border: `${isHead ? 2 : 1.5}px solid ${isHead ? "var(--accent)" : "var(--muted)"}` }}
        />
        <div className="grow" style={{ width: 1.5, background: isLast ? "transparent" : rail }} />
      </div>
      <div className="grow">
        <div
          {...bind}
          className="col"
          onClick={() => onInspectCommit(e.commitId)}
          style={{
            gap: 6,
            margin: "0 10px 8px 0",
            padding: "8px 10px",
            borderRadius: 8,
            cursor: "pointer",
            background: hov ? "var(--hover)" : isHead ? alpha("var(--accent)", 0.06) : "var(--panel)",
            border: `1px solid ${isHead ? alpha("var(--accent)", 0.35) : "var(--border)"}`,
          }}
        >
          <div className="row" style={{ gap: 6 }}>
            <span className="shrink0" style={{ padding: "2px 6px", borderRadius: 4, background: alpha(badge, 0.16), ...meta(badge, true, 700) }}>{e.selector}</span>
            <span className="shrink0" style={meta("var(--muted)", true)}>{e.shortId}</span>
            <div className="grow" />
            <span className="shrink0" style={meta("var(--muted)")}>{e.relativeTime}</span>
          </div>
          <span
            style={{
              display: "-webkit-box",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: 2,
              overflow: "hidden",
              fontSize: ts(12),
              lineHeight: 1.35,
              color: "var(--text)",
              fontWeight: isHead ? 600 : 400,
              overflowWrap: "break-word",
            }}
          >
            {e.action}
          </span>
          <div className="row" style={{ flexWrap: "wrap", columnGap: 6, rowGap: 4 }}>
            <ActionPill icon={Ic.compare} label="Diff" tooltip="Inspect commit diff" enabled onTap={() => onInspectCommit(e.commitId)} />
            <ActionPill label="Detach" tooltip="Checkout detached HEAD here" enabled={!mutating} onTap={travel("detach")} />
            <ActionPill label="Soft" tooltip="Soft-reset HEAD here (keep staged)" enabled={!mutating} onTap={travel("soft")} />
            <ActionPill label="Keep" tooltip="Mixed-reset HEAD here (keep working tree)" primary={isFirstUndo} enabled={!mutating} onTap={travel("keep")} />
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionPill({ icon, label, tooltip, enabled, onTap, primary = false }: {
  icon?: IconData;
  label: string;
  tooltip: string;
  enabled: boolean;
  onTap: () => void;
  primary?: boolean;
}) {
  const [hov, bind] = useHover();
  const fg = primary ? "var(--pill-on-accent)" : "var(--text)";
  return (
    <Tooltip message={tooltip}>
      <div
        {...bind}
        role="button"
        aria-disabled={!enabled}
        className="row"
        onClick={
          enabled
            ? (ev) => {
                ev.stopPropagation();
                onTap();
              }
            : undefined
        }
        style={{
          gap: 4,
          padding: "4px 8px",
          borderRadius: 5,
          cursor: enabled ? "pointer" : "default",
          opacity: enabled ? 1 : 0.45,
          background: primary ? "var(--accent)" : hov ? "var(--selected)" : "var(--field)",
          border: `1px solid ${primary ? "var(--accent)" : "var(--border)"}`,
        }}
      >
        {icon && <Ico icon={icon} size={11.5} tint={fg} />}
        <span style={{ fontSize: ts(11), lineHeight: 1, fontWeight: primary ? 600 : 500, color: fg, whiteSpace: "nowrap" }}>{label}</span>
      </div>
    </Tooltip>
  );
}
