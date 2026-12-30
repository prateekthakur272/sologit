import { useMemo, useEffect, useRef, useState } from "react";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import { Barrier, layers, Positioned } from "./popup";
import styles from "./contextMenu.module.css";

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

function Row({
  item,
  gutter,
  forceHover,
  onHover,
  onClick,
}: {
  item: MenuItem;
  gutter: boolean;
  forceHover: boolean;
  onHover: (r: DOMRect) => void;
  onClick: (r: DOMRect) => void;
}) {
  const [hov, setHov] = useState(false);
  const active = hov || forceHover;
  return (
    <div
      role="menuitem"
      className={cx("row", styles.item, item.danger && styles.danger, active && styles.active)}
      onMouseEnter={(e) => {
        setHov(true);
        onHover(e.currentTarget.getBoundingClientRect());
      }}
      onMouseLeave={() => setHov(false)}
      onClick={(e) => onClick(e.currentTarget.getBoundingClientRect())}
    >
      {gutter && (
        <div className={cx("shrink0", styles.gutter)}>
          {item.icon && <Ico icon={item.icon} size={13.5} tint={item.danger ? "var(--err)" : active ? "var(--accent)" : "var(--muted)"} />}
        </div>
      )}
      <span className={cx("grow", styles.label)}>{item.label}</span>
      {hasSubmenu(item) ? (
        <div className={styles.trailing}>
          <Ico icon={Ic.chevronRight} size={14} />
        </div>
      ) : item.shortcut ? (
        <span className={styles.shortcut}>{item.shortcut}</span>
      ) : null}
    </div>
  );
}

function Card({
  items,
  activeSub,
  onHover,
  onPick,
}: {
  items: MenuItem[];
  activeSub?: number | null;
  onHover: (i: number, r: DOMRect) => void;
  onPick: (item: MenuItem, r: DOMRect, i: number) => void;
}) {
  const gutter = items.some((i) => i.icon);
  return (
    <div role="menu" className={styles.card}>
      {items.map((item, i) =>
        item.label === null ? (
          <div key={i} className={styles.divider} />
        ) : (
          <Row
            key={i}
            item={item}
            gutter={gutter}
            forceHover={activeSub === i}
            onHover={(r) => onHover(i, r)}
            onClick={(r) => onPick(item, r, i)}
          />
        ),
      )}
    </div>
  );
}

function Menu({ items, at, onDone }: { items: MenuItem[]; at: Point; onDone: (action?: () => void) => void }) {
  const [sub, setSub] = useState<{ index: number; at: Point; width: number } | null>(null);
  const openSub = (index: number, r: DOMRect) =>
    setSub((s) => (s?.index === index ? s : { index, at: { x: r.right - 2, y: r.top - 5 }, width: r.width }));
  const place = useMemo(() => placeMenu({ x: at.x, y: at.y }, 0), [at.x, at.y]);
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
export function ContextMenu({
  open,
  onDismiss,
  items,
  position,
}: {
  open: boolean;
  onDismiss: () => void;
  items: MenuItem[];
  position?: Point | null;
}) {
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
  return <span ref={marker} hidden />;
}
