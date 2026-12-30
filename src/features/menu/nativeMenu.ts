/** Mirrors the menu data into the macOS menu bar. */
import { Menu, MenuItem, PredefinedMenuItem, Submenu } from "@tauri-apps/api/menu";
import { AppConfig } from "@/shared/lib/config";
import { Log } from "@/shared/lib/log";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { buildMenus } from "./menus";
import type { MenuEntry, Shortcut } from "./types";

const accelerator = (s?: Shortcut) =>
  s
    ? [(s.primary ?? true) && "CmdOrCtrl", s.control && "Ctrl", s.shift && "Shift", s.key.toUpperCase()].filter(Boolean).join("+")
    : undefined;

const separator = () => PredefinedMenuItem.new({ item: "Separator" });

type Native = MenuItem | Submenu | PredefinedMenuItem;

function build(items: MenuEntry[], enabled: boolean): Promise<Native[]> {
  return Promise.all(
    items.map((e): Promise<Native> => {
      if (e.type === "separator") return separator();
      if (e.type === "submenu") return build(e.items, e.enabled && enabled).then((sub) => Submenu.new({ text: e.label, items: sub }));
      return MenuItem.new({
        text: e.checked ? `✓ ${e.label}` : e.label,
        accelerator: accelerator(e.shortcut),
        enabled: e.enabled && enabled,
        action: () => e.action(),
      });
    }),
  );
}

/** Everything that changes what the menu shows. */
function signature(items: MenuEntry[]): unknown {
  return items.map((e) =>
    e.type === "separator" ? 0 : e.type === "submenu" ? [e.label, e.enabled, signature(e.items)] : [e.label, e.enabled, e.checked],
  );
}

export function createNativeMenuSync(quit: () => void, minimize: () => void) {
  let last = "";
  let queue: Promise<unknown> = Promise.resolve();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Actions read live state when invoked, so only visible changes need a rebuild.
  const specs = () => buildMenus({ isMac: true, quit, minimize });

  async function install() {
    const menus = specs();
    const sig = JSON.stringify([
      menus.map((m) => [m.label, signature(m.items)]),
      useRepoStore.getState().activePath,
      useAppStore.getState().activeRepoPath,
    ]);
    if (sig === last) return;
    last = sig;
    const predefined = (item: "Services" | "Hide" | "HideOthers" | "ShowAll" | "Undo" | "Redo" | "Cut" | "Copy" | "Paste" | "SelectAll") =>
      PredefinedMenuItem.new({ item });
    const app = await Submenu.new({
      text: AppConfig.NAME,
      items: [
        await MenuItem.new({ text: `About ${AppConfig.NAME}`, action: () => useUiStore.getState().setModal({ kind: "about" }) }),
        await separator(),
        await MenuItem.new({ text: "Preferences…", accelerator: "CmdOrCtrl+,", action: () => useUiStore.getState().openPreferences() }),
        await separator(),
        await predefined("Services"),
        await separator(),
        await predefined("Hide"),
        await predefined("HideOthers"),
        await predefined("ShowAll"),
        await separator(),
        await MenuItem.new({ text: `Quit ${AppConfig.NAME}`, accelerator: "CmdOrCtrl+Q", action: quit }),
      ],
    });
    // The webview only gets the clipboard shortcuts in text fields when an Edit menu provides them.
    const edit = await Submenu.new({
      text: "Edit",
      items: [
        await predefined("Undo"),
        await predefined("Redo"),
        await separator(),
        await predefined("Cut"),
        await predefined("Copy"),
        await predefined("Paste"),
        await predefined("SelectAll"),
      ],
    });
    const rest = await Promise.all(menus.map(async (m) => Submenu.new({ text: m.label, items: await build(m.items, true) })));
    const menu = await Menu.new({ items: [app, rest[0], edit, ...rest.slice(1)] });
    await menu.setAsAppMenu();
  }

  return () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      queue = queue.then(install).catch((e) => {
        last = "";
        Log.warning("menu", "Cannot build the menu bar", e);
      });
    }, 100);
  };
}
