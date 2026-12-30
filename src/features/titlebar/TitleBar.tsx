import { buildMenus } from "@/features/menu/menus";
import { type MenuOverlay } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha } from "@/shared/theme/theme";
import { useAppState, useRepo } from "@/state/context";
import { TitleMenus } from "./TitleMenus";
import { TitleBarDrag, type WindowChrome, WindowControls } from "./WindowChrome";
import { cx, cssVars } from "@/shared/lib/css";
import styles from "./TitleBar.module.css";

export const TITLE_BAR_HEIGHT = 30;

export function TitleBar({ chrome, overlay }: { chrome: WindowChrome; overlay: MenuOverlay }) {
  const state = useAppState();
  const repo = useRepo();
  const info = repo.snapshot?.info;
  const title = info ? `${AppConfig.NAME} — ${info.name}` : `${AppConfig.NAME} — a desktop Git client`;
  const onAccent = "var(--on-title)";
  return (
    <TitleBarDrag className={styles.bar} style={cssVars({ "--height": `${TITLE_BAR_HEIGHT}px` })}>
      <div className={cx("row fill", styles.content)}>
        {chrome.leftInset > 0 && <div className={cx("shrink0", styles.inset)} style={cssVars({ "--width": `${chrome.leftInset}px` })} />}
        {chrome.inlineMenus && (
          <>
            <Ico icon={Ic.logo} tint={onAccent} size={16} />
            <TitleMenus
              menus={buildMenus(state, repo, { isMac: false, quit: chrome.onQuit, minimize: chrome.onMinimize })}
              tm={state.titleMenu}
              overlay={overlay}
            />
          </>
        )}
        <div className="grow" />
        {chrome.controls && <WindowControls chrome={chrome} />}
      </div>
      <div className={chrome.inlineMenus ? "title-caption inline-menus" : "title-caption"}>
        <div className={styles.caption}>
          <T text={title} color={alpha(onAccent, 0.9)} size={12} weight={600} maxLines={1} ellipsis />
        </div>
      </div>
    </TitleBarDrag>
  );
}
