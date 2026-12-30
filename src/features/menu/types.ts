/** The application menu bar as plain data, rendered natively on macOS and inline on Windows / Linux. */

/** A keyboard shortcut. `primary` is ⌘ on a Mac and Ctrl elsewhere. */
export interface Shortcut {
  key: string;
  primary?: boolean;
  shift?: boolean;
  control?: boolean;
}

export type MenuEntry =
  | { type: "separator" }
  | { type: "item"; label: string; shortcut?: Shortcut; enabled: boolean; checked?: boolean; action: () => void }
  | { type: "submenu"; label: string; items: MenuEntry[]; enabled: boolean };

export interface MenuSpec {
  label: string;
  items: MenuEntry[];
}

export function shortcutLabel(s: Shortcut, isMac: boolean): string {
  const primary = s.primary ?? true;
  const names: Record<string, string> = {
    Enter: isMac ? "↵" : "Enter",
    ",": ",",
    "=": isMac ? "+" : "=",
    "-": "−",
    "0": "0",
    Tab: isMac ? "⇥" : "Tab",
  };
  const k = names[s.key] ?? (/^[A-Za-z]$/.test(s.key) ? s.key.toUpperCase() : "?");
  if (isMac) return (s.control ? "⌃" : "") + (s.shift ? "⇧" : "") + (primary ? "⌘" : "") + k;
  return [...(primary || s.control ? ["Ctrl"] : []), ...(s.shift ? ["Shift"] : []), k].join("+");
}
