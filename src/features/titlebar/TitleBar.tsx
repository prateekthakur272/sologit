import { AppMenus } from "@/features/menu/menus";
import { MenuOverlay } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { TitleMenus } from "./TitleMenus";
import { TitleBarDrag, type WindowChrome, WindowControls } from "./WindowChrome";

export const TITLE_BAR_HEIGHT = 30;

export function TitleBar({ state, repo, chrome, overlay }: { state: AppState; repo: RepoController; chrome: WindowChrome; overlay: MenuOverlay }) {
  const info = repo.snapshot?.info;
  const title = info ? `${AppConfig.NAME} — ${info.name}` : `${AppConfig.NAME} — a desktop Git client`;
  const onAccent = "var(--on-title)";
  return (
    <TitleBarDrag
      style={{ height: TITLE_BAR_HEIGHT, position: "relative", background: "var(--accent)", boxShadow: "var(--title-line)", containerType: "inline-size" }}
    >
      <div className="row fill" style={{ paddingLeft: 10, gap: 6 }}>
        {chrome.leftInset > 0 && <div className="shrink0" style={{ width: chrome.leftInset }} />}
        {chrome.inlineMenus && (
          <>
            <Ico icon={Ic.logo} tint={onAccent} size={16} />
            <TitleMenus menus={AppMenus.build(state, { repo, isMac: false, quit: chrome.onQuit, minimize: chrome.onMinimize })} tm={state.titleMenu} overlay={overlay} />
          </>
        )}
        <div className="grow" />
        {chrome.controls && <WindowControls chrome={chrome} />}
      </div>
      <div className={chrome.inlineMenus ? "title-caption inline-menus" : "title-caption"}>
        <div style={{ maxWidth: 420, minWidth: 0 }}>
          <T text={title} color={alpha(onAccent, 0.9)} size={12} weight={600} maxLines={1} ellipsis />
        </div>
      </div>
    </TitleBarDrag>
  );
}
