/** The menu bar drawn inside the title bar (Windows / Linux), from the same data the native macOS bar uses. */
import { useEffect, useLayoutEffect, useRef } from "react";
import { type MenuEntry, type MenuSpec, shortcutLabel } from "@/features/menu/types";
import { Clickable } from "@/shared/components/modifiers";
import { type MenuOverlay, rectOf } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { useListen } from "@/shared/lib/store";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha } from "@/shared/theme/theme";
import type { TitleMenuState } from "@/state/appState";
import { cx } from "@/shared/lib/css";
import styles from "./TitleMenus.module.css";

function Item({ e, indent, tm }: { e: Extract<MenuEntry, { type: "item" }>; indent: boolean; tm: TitleMenuState }) {
  return (
    <Clickable
      onClick={() => {
        tm.close();
        e.action();
      }}
      enabled={e.enabled}
    >
      <div className={cx("row", styles.item, e.enabled && styles.enabled)}>
        <div className={cx("row shrink0", styles.check, indent && styles.indent)}>
          {e.checked && <Ico icon={Ic.check} tint="var(--accent)" size={14} />}
        </div>
        <div className="grow">
          <T text={e.label} color={e.enabled ? "var(--text)" : alpha("var(--muted)", 0.6)} maxLines={1} />
        </div>
        {e.shortcut && <T text={shortcutLabel(e.shortcut, false)} color="var(--muted)" size={11} maxLines={1} />}
      </div>
    </Clickable>
  );
}

function entries(items: MenuEntry[], indent: boolean, tm: TitleMenuState): React.ReactNode[] {
  return items.map((e, i) => {
    if (e.type === "separator") return <div key={i} className={styles.separator} />;
    if (e.type === "submenu") {
      return (
        <div key={i}>
          <div className={styles.submenuLabel}>
            <T text={e.label.toUpperCase()} color="var(--muted)" size={10} weight={600} />
          </div>
          {entries(e.items, true, tm)}
        </div>
      );
    }
    return <Item key={i} e={e} indent={indent} tm={tm} />;
  });
}

function MenuPanel({ menu, tm }: { menu: MenuSpec; tm: TitleMenuState }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    tm.panel = rectOf(ref.current!);
  });
  return (
    <div ref={ref} className={styles.panel}>
      {entries(menu.items, false, tm)}
    </div>
  );
}

export function TitleMenus({ menus, tm, overlay }: { menus: MenuSpec[]; tm: TitleMenuState; overlay: MenuOverlay }) {
  useListen(tm);
  const token = useRef({});
  const refs = useRef<Record<string, HTMLDivElement | null>>({});

  useLayoutEffect(() => {
    for (const m of menus) {
      const el = refs.current[m.label];
      if (el) tm.anchors[m.label] = rectOf(el);
    }
    const menu = menus.find((m) => m.label === tm.open);
    const a = menu && tm.anchors[menu.label];
    if (menu && a) {
      const rows = menu.items.reduce((n, e) => n + (e.type === "submenu" ? e.items.length + 1 : 1), 0);
      overlay.show(token.current, a.left, a.top, a.bottom, rows * 30 + 16, () => <MenuPanel menu={menu} tm={tm} />);
    } else overlay.hide(token.current);
  });
  useEffect(
    () => () => {
      overlay.hide(token.current);
      tm.close();
    },
    [overlay, tm],
  );

  return (
    <div className="row">
      {menus.map((m) => (
        <TitleButton key={m.label} label={m.label} tm={tm} setRef={(el) => (refs.current[m.label] = el)} />
      ))}
    </div>
  );
}

function TitleButton({ label, tm, setRef }: { label: string; tm: TitleMenuState; setRef: (el: HTMLDivElement | null) => void }) {
  const on = tm.open === label;
  return (
    <Clickable onClick={() => (tm.open = on ? null : label)} radius={4}>
      <div
        ref={setRef}
        onMouseEnter={() => {
          if (tm.open !== null && tm.open !== label) tm.open = label;
        }}
        className={cx(styles.title, on && styles.open)}
      >
        <T text={label} size={12} weight={on ? 600 : undefined} softWrap={false} />
      </div>
    </Clickable>
  );
}
