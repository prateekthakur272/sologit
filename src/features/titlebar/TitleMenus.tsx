/** The menu bar drawn inside the title bar (Windows / Linux), from the same data the native macOS bar uses. */
import { useEffect, useLayoutEffect, useRef } from "react";
import { type MenuEntry, type MenuSpec, shortcutLabel } from "@/features/menu/menus";
import { Clickable, useHover } from "@/shared/components/modifiers";
import { type MenuOverlay, rectOf } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { useListen } from "@/shared/lib/store";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha } from "@/shared/theme/theme";
import type { TitleMenuState } from "@/state/appState";

function Item({ e, indent, tm }: { e: Extract<MenuEntry, { type: "item" }>; indent: boolean; tm: TitleMenuState }) {
  const [hov, bind] = useHover();
  return (
    <Clickable
      onClick={() => {
        tm.close();
        e.action();
      }}
      enabled={e.enabled}
    >
      <div {...bind} className="row" style={{ height: 28, padding: "0 12px", gap: 8, background: hov && e.enabled ? alpha("var(--accent)", 0.14) : "transparent" }}>
        <div className="row shrink0" style={{ width: indent ? 30 : 16, justifyContent: "flex-end" }}>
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
    if (e.type === "separator") return <div key={i} style={{ height: 1, margin: "3px 0", background: "var(--border)" }} />;
    if (e.type === "submenu") {
      return (
        <div key={i}>
          <div style={{ padding: "6px 0 2px 14px" }}>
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
    <div ref={ref} style={{ width: 300, maxHeight: "calc(100vh - 40px)", overflowY: "auto", padding: "4px 0", borderRadius: 8, background: "var(--panel)", border: "1px solid var(--border)", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)" }}>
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
  const [hov, bind] = useHover();
  const on = tm.open === label;
  return (
    <Clickable onClick={() => (tm.open = on ? null : label)} radius={4}>
      <div
        ref={setRef}
        {...bind}
        onMouseEnter={() => {
          bind.onMouseEnter();
          if (tm.open !== null && tm.open !== label) tm.open = label;
        }}
        style={{ padding: "4px 9px", borderRadius: 4, background: on || hov ? "var(--hover)" : "transparent" }}
      >
        <T text={label} size={12} weight={on ? 600 : undefined} softWrap={false} />
      </div>
    </Clickable>
  );
}
