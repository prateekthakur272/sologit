import { useCallback, useEffect, useRef, useState } from "react";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import { Barrier, layers, Positioned } from "./popup";

/** A menu entry; a missing `label` is a divider. A non-empty `submenu` cascades. */
export interface MenuItem {
  label: string | null;
  icon?: IconData;
  shortcut?: string;
  danger?: boolean;
  submenu?: MenuItem[];
  action?: () => void;
}

export const menuDivider: MenuItem = { label: null };

export interface Point {
  x: number;
  y: number;
}

const hasSubmenu = (i: MenuItem) => !!i.submenu && i.submenu.length > 0;

function placeMenu(at: Point, anchorWidth: number) {
  return (w: number, h: number) => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    let x = at.x;
    if (x + w > W - 10) {
      const left = at.x - anchorWidth - w + 4;
      x = anchorWidth > 0 && left >= 10 ? left : Math.max(10, W - w - 10);
    }
    if (x < 10) x = 10;
    let y = at.y;
    if (y + h > H - 10) {
      const above = at.y - h;
      y = above >= 10 ? above : Math.max(10, H - h - 10);
    }
    return { x, y: Math.max(10, y) };
  };
}

function Row({ item, gutter, forceHover, onHover, onClick }: {
  item: MenuItem;
  gutter: boolean;
  forceHover: boolean;
  onHover: (r: DOMRect) => void;
  onClick: (r: DOMRect) => void;
}) {
  const [hov, setHov] = useState(false);
  const active = hov || forceHover;
  const textColor = item.danger ? "var(--err)" : "var(--text)";
  return (
    <div
      role="menuitem"
      className="row"
      onMouseEnter={(e) => {
        setHov(true);
        onHover(e.currentTarget.getBoundingClientRect());
      }}
      onMouseLeave={() => setHov(false)}
      onClick={(e) => onClick(e.currentTarget.getBoundingClientRect())}
      style={{
        height: 28,
        margin: "1px 0",
        padding: "0 8px",
        borderRadius: 5,
        cursor: "pointer",
        background: active ? (item.danger ? alpha("var(--err)", 0.15) : "var(--hover)") : "transparent",
      }}
    >
      {gutter && (
        <div className="shrink0" style={{ width: 18, marginRight: 8 }}>
          {item.icon && <Ico icon={item.icon} size={13.5} tint={item.danger ? "var(--err)" : active ? "var(--accent)" : "var(--muted)"} />}
        </div>
      )}
      <span className="grow" style={{ fontSize: ts(12.5), lineHeight: 1.25, color: textColor, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {item.label}
      </span>
      {hasSubmenu(item) ? (
        <div style={{ marginLeft: 14 }}>
          <Ico icon={Ic.chevronRight} size={14} />
        </div>
      ) : item.shortcut ? (
        <span style={{ marginLeft: 14, padding: "1.5px 4px", borderRadius: 3, background: "var(--field)", fontFamily: "var(--mono)", fontSize: ts(10), lineHeight: 1, color: "var(--muted)" }}>
          {item.shortcut}
        </span>
      ) : null}
    </div>
  );
}

function Card({ items, activeSub, onHover, onPick }: {
  items: MenuItem[];
  activeSub?: number | null;
  onHover: (i: number, r: DOMRect) => void;
  onPick: (item: MenuItem, r: DOMRect, i: number) => void;
}) {
  const gutter = items.some((i) => i.icon);
  return (
    <div
      role="menu"
      style={{
        minWidth: 170,
        maxWidth: 280,
        maxHeight: window.innerHeight - 24,
        overflowY: "auto",
        padding: "5px 4px",
        borderRadius: 8,
        background: "var(--panel)",
        border: `1px solid ${alpha("var(--border)", 0.9)}`,
        boxShadow: "var(--menu-shadow)",
      }}
    >
      {items.map((item, i) =>
        item.label === null ? (
          <div key={i} style={{ height: 1, margin: "4px 4px", background: alpha("var(--border)", 0.6) }} />
        ) : (
          <Row key={i} item={item} gutter={gutter} forceHover={activeSub === i} onHover={(r) => onHover(i, r)} onClick={(r) => onPick(item, r, i)} />
        ),
      )}
    </div>
  );
}

function Menu({ items, at, onDone }: { items: MenuItem[]; at: Point; onDone: (action?: () => void) => void }) {
  const [sub, setSub] = useState<{ index: number; at: Point; width: number } | null>(null);
  const openSub = (index: number, r: DOMRect) => setSub((s) => (s?.index === index ? s : { index, at: { x: r.right - 2, y: r.top - 5 }, width: r.width }));
  const place = useCallback(placeMenu(at, 0), [at.x, at.y]);
  const subItems = sub ? items[sub.index]?.submenu : undefined;
  return (
    <Barrier onDismiss={() => onDone()}>
      <Positioned place={place}>
        <Card
          items={items}
          activeSub={sub?.index}
          onHover={(i, r) => (hasSubmenu(items[i]) ? openSub(i, r) : setSub(null))}
          onPick={(item, r, i) => (hasSubmenu(item) ? openSub(i, r) : onDone(item.action))}
        />
      </Positioned>
      {sub && subItems && (
        <Positioned key={sub.index} place={placeMenu(sub.at, sub.width)}>
          <Card items={subItems} onHover={() => {}} onPick={(item) => !hasSubmenu(item) && onDone(item.action)} />
        </Positioned>
      )}
    </Barrier>
  );
}

/** Opens a context menu at `at`; `onClose` runs before the picked action. */
export function showContextMenu(items: MenuItem[], at: Point, onClose?: () => void) {
  return layers.push((id) => (
    <Menu
      items={items}
      at={at}
      onDone={(action) => {
        layers.remove(id);
        onClose?.();
        action?.();
      }}
    />
  ));
}

/**
 * Declarative popup menu. Opens at `position` (window coordinates) when given, otherwise at the
 * top-left corner of the parent element.
 */
export function ContextMenu({ open, onDismiss, items, position }: { open: boolean; onDismiss: () => void; items: MenuItem[]; position?: Point | null }) {
  const marker = useRef<HTMLSpanElement>(null);
  const showing = useRef<number | null>(null);
  useEffect(() => {
    if (!open || showing.current !== null) return;
    const box = marker.current?.parentElement?.getBoundingClientRect();
    showing.current = showContextMenu(items, position ?? { x: box?.left ?? 0, y: box?.top ?? 0 }, () => {
      showing.current = null;
      onDismiss();
    });
  });
  useEffect(
    () => () => {
      if (showing.current !== null) layers.remove(showing.current);
      showing.current = null;
    },
    [],
  );
  return <span ref={marker} style={{ display: "none" }} />;
}
