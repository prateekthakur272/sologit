/** The menu bar drawn inside the title bar (Windows / Linux), from the same data the native macOS bar uses. */
import { useEffect, useLayoutEffect, useRef } from "react";
import { type MenuEntry, type MenuSpec, shortcutLabel } from "@/features/menu/types";
import { Clickable } from "@/shared/components/modifiers";
import { type MenuOverlay, rectOf } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha } from "@/shared/theme/theme";
import { titleMenuAnchors, useUiStore } from "@/state/uiStore";
import styles from "./TitleMenus.module.css";

function Item({ e, indent }: { e: Extract<MenuEntry, { type: "item" }>; indent: boolean }) {
  const closeTitleMenu = useUiStore((s) => s.closeTitleMenu);
  return (
    <Clickable
      onClick={() => {
        closeTitleMenu();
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

function entries(items: MenuEntry[], indent: boolean): React.ReactNode[] {
  return items.map((e, i) => {
    if (e.type === "separator") return <div key={i} className={styles.separator} />;
    if (e.type === "submenu") {
      return (
        <div key={i}>
          <div className={styles.submenuLabel}>
            <T text={e.label.toUpperCase()} color="var(--muted)" size={10} weight={600} />
          </div>
          {entries(e.items, true)}
        </div>
      );
    }
    return <Item key={i} e={e} indent={indent} />;
  });
}

function MenuPanel({ menu }: { menu: MenuSpec }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    useUiStore.getState().setTitleMenuPanel(rectOf(ref.current!));
  });
  return (
    <div ref={ref} className={styles.panel}>
      {entries(menu.items, false)}
    </div>
  );
}

export function TitleMenus({ menus, overlay }: { menus: MenuSpec[]; overlay: MenuOverlay }) {
  const open = useUiStore((s) => s.titleMenuOpen);
  const token = useRef({});
  const refs = useRef<Record<string, HTMLDivElement | null>>({});

  useLayoutEffect(() => {
    for (const m of menus) {
      const el = refs.current[m.label];
      if (el) titleMenuAnchors[m.label] = rectOf(el);
    }
    const menu = menus.find((m) => m.label === open);
    const a = menu && titleMenuAnchors[menu.label];
    if (menu && a) {
      const rows = menu.items.reduce((n, e) => n + (e.type === "submenu" ? e.items.length + 1 : 1), 0);
      overlay.show(token.current, a.left, a.top, a.bottom, rows * 30 + 16, () => <MenuPanel menu={menu} />);
    } else overlay.hide(token.current);
  });
  useEffect(
    () => () => {
      overlay.hide(token.current);
      useUiStore.getState().closeTitleMenu();
    },
    [overlay],
  );

  return (
    <div className="row">
      {menus.map((m) => (
        <TitleButton key={m.label} label={m.label} setRef={(el) => (refs.current[m.label] = el)} />
      ))}
    </div>
  );
}

function TitleButton({ label, setRef }: { label: string; setRef: (el: HTMLDivElement | null) => void }) {
  const open = useUiStore((s) => s.titleMenuOpen);
  const setOpen = useUiStore((s) => s.setTitleMenuOpen);
  const on = open === label;
  return (
    <Clickable onClick={() => setOpen(on ? null : label)} radius={4}>
      <div
        ref={setRef}
        onMouseEnter={() => {
          if (open !== null && open !== label) setOpen(label);
        }}
        className={cx(styles.title, on && styles.open)}
      >
        <T text={label} size={12} weight={on ? 600 : undefined} softWrap={false} />
      </div>
    </Clickable>
  );
}
