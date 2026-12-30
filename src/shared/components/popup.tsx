/** Transient layers: anchored popups (dropdowns) and the non-modal menu overlay. */
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Notifier, useListen } from "@/shared/lib/store";
import { Ic, Ico } from "@/shared/theme/icons";
import type { Rect } from "@/state/appState";
import { Clickable } from "./modifiers";
import { T } from "./text";

export type { Rect };

export function rectOf(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
}

/* ---- root layer stack ---- */

class Layers extends Notifier {
  items: { id: number; node: ReactNode }[] = [];
  private seq = 0;
  push(build: (id: number) => ReactNode): number {
    const id = ++this.seq;
    this.items = [...this.items, { id, node: build(id) }];
    this.notify();
    return id;
  }
  update(id: number, node: ReactNode) {
    this.items = this.items.map((i) => (i.id === id ? { id, node } : i));
    this.notify();
  }
  remove(id: number) {
    if (!this.items.some((i) => i.id === id)) return;
    this.items = this.items.filter((i) => i.id !== id);
    this.notify();
  }
}

export const layers = new Layers();

export function LayerHost() {
  useListen(layers);
  return (
    <>
      {layers.items.map((i) => (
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
      style={{ position: "fixed", inset: 0, zIndex: 40, animation: "fade-in 90ms ease-out" }}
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
export function Positioned({ place, children, measureKey }: { place: (w: number, h: number) => { x: number; y: number }; children: ReactNode; measureKey?: unknown }) {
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
    <div ref={ref} style={{ position: "fixed", left: pos?.x ?? 0, top: pos?.y ?? 0, visibility: pos ? "visible" : "hidden", width: "max-content" }}>
      {children}
    </div>
  );
}

export type PopupBuilder<R> = (close: (value?: R) => void) => ReactNode;

/** Opens a menu panel just below `anchor`. Resolves with the value passed to `close`. */
export function showAnchoredPopup<R>({ anchor, builder, width, offset = { x: 0, y: 0 }, radius = 4 }: {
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
              style={{
                width,
                minWidth: width ?? 112,
                maxWidth: width ?? 280,
                maxHeight: window.innerHeight - 16,
                overflowY: "auto",
                padding: "8px 0",
                borderRadius: radius,
                background: "var(--panel)",
                boxShadow: "0 1px 3px rgb(0 0 0 / 0.3), 0 4px 8px 3px rgb(0 0 0 / 0.15)",
              }}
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
      <div className="row" style={{ minHeight: 36, padding: "2px 14px" }}>
        {children}
      </div>
    </Clickable>
  );
}

/** Dropdown selector that opens a menu below the field. */
export function Dropdown({ selected, options, onSelect, color, weight, optionColor, bordered = true }: {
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
      <div
        className="row"
        style={{ height: 28, padding: "0 10px", gap: 6, borderRadius: 5, background: bordered ? "var(--field)" : undefined, boxShadow: bordered ? "inset 0 0 0 1px var(--border)" : undefined }}
      >
        <T text={selected} color={color} weight={weight} maxLines={1} ellipsis />
        <Ico icon={Ic.dropDown} size={16} />
      </div>
    </Clickable>
  );
}

/* ---- menu overlay: never blocks input outside the menu ---- */

export class MenuOverlay extends Notifier {
  owner: unknown = null;
  x = 0;
  yTop = 0;
  yBottom = 0;
  estHeight = 0;
  content: (() => ReactNode) | null = null;

  show(owner: unknown, x: number, yTop: number, yBottom: number, estHeight: number, content: () => ReactNode) {
    Object.assign(this, { owner, x, yTop, yBottom, estHeight, content });
    this.notify();
  }
  hide(owner: unknown) {
    if (this.owner !== owner) return;
    this.owner = null;
    this.content = null;
    this.notify();
  }
}

export function MenuOverlayHost({ overlay }: { overlay: MenuOverlay }) {
  useListen(overlay);
  if (!overlay.content) return null;
  const menuW = 380;
  const flip = overlay.yBottom + overlay.estHeight > window.innerHeight && overlay.yTop - overlay.estHeight > 0;
  const x = Math.min(Math.max(0, overlay.x), Math.max(0, window.innerWidth - menuW - 8));
  const y = flip ? overlay.yTop - overlay.estHeight - 4 : overlay.yBottom + 4;
  return <div style={{ position: "fixed", left: x, top: y, zIndex: 30 }}>{overlay.content()}</div>;
}
