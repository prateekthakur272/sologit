/** Transient layers: anchored popups (dropdowns) and the non-modal menu overlay. */
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { create } from "zustand";
import { cssVars, cx } from "@/shared/lib/css";
import type { Rect } from "@/shared/lib/model";
import { Ic, Ico } from "@/shared/theme/icons";
import { Clickable } from "./modifiers";
import { T } from "./text";
import styles from "./popup.module.css";

export type { Rect };

export function rectOf(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
}

/* ---- root layer stack ---- */

interface LayersState {
  items: { id: number; node: ReactNode }[];
  push: (build: (id: number) => ReactNode) => number;
  update: (id: number, node: ReactNode) => void;
  remove: (id: number) => void;
}

let layerSeq = 0;

const useLayersStore = create<LayersState>()((set, get) => ({
  items: [],
  push: (build) => {
    const id = ++layerSeq;
    set({ items: [...get().items, { id, node: build(id) }] });
    return id;
  },
  update: (id, node) => {
    set({ items: get().items.map((i) => (i.id === id ? { id, node } : i)) });
  },
  remove: (id) => {
    if (!get().items.some((i) => i.id === id)) return;
    set({ items: get().items.filter((i) => i.id !== id) });
  },
}));

export const layers = {
  push: (build: (id: number) => ReactNode) => useLayersStore.getState().push(build),
  update: (id: number, node: ReactNode) => useLayersStore.getState().update(id, node),
  remove: (id: number) => useLayersStore.getState().remove(id),
};

export function LayerHost() {
  const items = useLayersStore((s) => s.items);
  return (
    <>
      {items.map((i) => (
        <div key={i.id}>{i.node}</div>
      ))}
    </>
  );
}

/** Full-window barrier: a click outside or Escape dismisses, and the click goes no further. */
export function Barrier({ onDismiss, children }: { onDismiss: () => void; children: ReactNode }) {
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      dismiss.current();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  return (
    <div
      className={styles.barrier}
      onMouseDown={(e) => {
        stop(e);
        if (e.target === e.currentTarget) dismiss.current();
      }}
      onClick={stop}
      onContextMenu={(e) => {
        e.preventDefault();
        stop(e);
        if (e.target === e.currentTarget) dismiss.current();
      }}
    >
      {children}
    </div>
  );
}

/** Measures its content, then places it with `place(width, height)`. */
export function Positioned({
  place,
  children,
  measureKey,
}: {
  place: (w: number, h: number) => { x: number; y: number };
  children: ReactNode;
  measureKey?: unknown;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const run = () => {
      const next = place(el.offsetWidth, el.offsetHeight);
      setPos((p) => (p && p.x === next.x && p.y === next.y ? p : next));
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measureKey, place]);
  return (
    <div
      ref={ref}
      className={cx(styles.positioned, !pos && styles.measuring)}
      style={cssVars({ "--x": `${pos?.x ?? 0}px`, "--y": `${pos?.y ?? 0}px` })}
    >
      {children}
    </div>
  );
}

export type PopupBuilder<R> = (close: (value?: R) => void) => ReactNode;

/** Opens a menu panel just below `anchor`. Resolves with the value passed to `close`. */
export function showAnchoredPopup<R>({
  anchor,
  builder,
  width,
  offset = { x: 0, y: 0 },
  radius = 4,
}: {
  anchor: Rect;
  builder: PopupBuilder<R>;
  width?: number;
  offset?: { x: number; y: number };
  radius?: number;
}): Promise<R | undefined> {
  return new Promise((resolve) => {
    layers.push((id) => {
      const close = (v?: R) => {
        layers.remove(id);
        resolve(v);
      };
      const place = (w: number, h: number) => {
        const W = window.innerWidth;
        const H = window.innerHeight;
        let x = anchor.left + offset.x;
        if (x + w > W - 8) x = W - 8 - w;
        if (x < 8) x = 8;
        let y = anchor.bottom + offset.y;
        if (y + h > H - 8) {
          const above = anchor.top - offset.y - h;
          y = above >= 8 ? above : Math.max(8, H - 8 - h);
        }
        return { x, y };
      };
      return (
        <Barrier onDismiss={() => close()}>
          <Positioned place={place}>
            <div
              className={styles.popup}
              style={cssVars({ "--width": width === undefined ? undefined : `${width}px`, "--radius": `${radius}px` })}
            >
              {builder(close)}
            </div>
          </Positioned>
        </Barrier>
      );
    });
  });
}

export function PopupRow({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <Clickable onClick={onClick} pointer>
      <div className={cx("row", styles.popupRow)}>{children}</div>
    </Clickable>
  );
}

/** Dropdown selector that opens a menu below the field. */
export function Dropdown({
  selected,
  options,
  onSelect,
  color,
  weight,
  optionColor,
  bordered = true,
}: {
  selected: string;
  options: string[];
  onSelect: (v: string) => void;
  color?: string;
  weight?: number;
  optionColor?: (o: string) => string | null | undefined;
  bordered?: boolean;
}) {
  return (
    <Clickable
      pointer
      radius={5}
      onClick={async (e) => {
        const v = await showAnchoredPopup<string>({
          anchor: rectOf(e.currentTarget),
          builder: (close) =>
            options.map((o) => (
              <PopupRow key={o} onClick={() => close(o)}>
                <T text={o} color={optionColor?.(o) ?? "var(--text)"} weight={o === selected ? 600 : undefined} />
              </PopupRow>
            )),
        });
        if (v !== undefined) onSelect(v);
      }}
    >
      <div className={cx("row", styles.select, bordered && styles.bordered)}>
        <T text={selected} color={color} weight={weight} maxLines={1} ellipsis />
        <Ico icon={Ic.dropDown} size={16} />
      </div>
    </Clickable>
  );
}

/* ---- menu overlay: never blocks input outside the menu ---- */

interface MenuOverlayState {
  owner: unknown;
  x: number;
  yTop: number;
  yBottom: number;
  estHeight: number;
  content: (() => ReactNode) | null;
}

export class MenuOverlay {
  readonly store = create<MenuOverlayState>()(() => ({
    owner: null,
    x: 0,
    yTop: 0,
    yBottom: 0,
    estHeight: 0,
    content: null,
  }));

  show(owner: unknown, x: number, yTop: number, yBottom: number, estHeight: number, content: () => ReactNode) {
    this.store.setState({ owner, x, yTop, yBottom, estHeight, content });
  }
  hide(owner: unknown) {
    if (this.store.getState().owner !== owner) return;
    this.store.setState({ owner: null, content: null });
  }
}

export function MenuOverlayHost({ overlay }: { overlay: MenuOverlay }) {
  const state = overlay.store();
  if (!state.content) return null;
  const menuW = 380;
  const flip = state.yBottom + state.estHeight > window.innerHeight && state.yTop - state.estHeight > 0;
  const x = Math.min(Math.max(0, state.x), Math.max(0, window.innerWidth - menuW - 8));
  const y = flip ? state.yTop - state.estHeight - 4 : state.yBottom + 4;
  return (
    <div className={styles.overlay} style={cssVars({ "--x": `${x}px`, "--y": `${y}px` })}>
      {state.content()}
    </div>
  );
}
