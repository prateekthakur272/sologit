import { buildMenus } from "@/features/menu/menus";
import { type MenuOverlay } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { cssVars, cx } from "@/shared/lib/css";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha } from "@/shared/theme/theme";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { TitleMenus } from "./TitleMenus";
import { TitleBarDrag, type WindowChrome, WindowControls } from "./WindowChrome";
import styles from "./TitleBar.module.css";

export const TITLE_BAR_HEIGHT = 30;

export function TitleBar({ chrome, overlay }: { chrome: WindowChrome; overlay: MenuOverlay }) {
  // Subscribe narrowly to values that affect the rendered title bar & menu labels.
  const repoName = useRepoStore((s) => s.snapshot?.info.name ?? null);
  useRepoStore((s) => s.centerTab);
  useRepoStore((s) => s.mutating);
  useRepoStore((s) => s.conflictedFiles.length);
  useRepoStore((s) => s.stashes.length);
  useAppStore((s) => s.activeRepoPath);
  useAppStore((s) => s.sidebarVisible);
  useAppStore((s) => s.settings);

  const title = repoName ? `${AppConfig.NAME} — ${repoName}` : `${AppConfig.NAME} — a desktop Git client`;
  const onAccent = "var(--on-title)";
  return (
    <TitleBarDrag className={styles.bar} style={cssVars({ "--height": `${TITLE_BAR_HEIGHT}px` })}>
      <div className={cx("row fill", styles.content)}>
        {chrome.leftInset > 0 && <div className={cx("shrink0", styles.inset)} style={cssVars({ "--width": `${chrome.leftInset}px` })} />}
        {chrome.inlineMenus && (
          <>
            <Ico icon={Ic.logo} tint={onAccent} size={16} />
            <TitleMenus menus={buildMenus({ isMac: false, quit: chrome.onQuit, minimize: chrome.onMinimize })} overlay={overlay} />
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
