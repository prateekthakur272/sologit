import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { IssueReport, Platform } from "@/shared/lib/platform";
import { Ic } from "@/shared/theme/icons";
import { useAppStore } from "@/state/appStore";
import { useUiStore } from "@/state/uiStore";
import { cx } from "@/shared/lib/css";
import styles from "./StatusActions.module.css";

/** The icon buttons at the left of the status bar. */
export function StatusActions() {
  const sidebarVisible = useAppStore((s) => s.sidebarVisible);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const update = useUiStore((s) => s.availableUpdate);
  const openPreferences = useUiStore((s) => s.openPreferences);
  const setModal = useUiStore((s) => s.setModal);
  return (
    <div className={cx("row shrink0", styles.actions)}>
      <IconBtn icon={Ic.sidebar} size={15} color={sidebarVisible ? "var(--accent)" : "var(--muted)"} onClick={toggleSidebar} />
      <IconBtn icon={Ic.settings} size={15} onClick={() => openPreferences()} />
      {update !== null && (
        <Tooltip message={`Update available: ${update} — click to download`}>
          <IconBtn
            icon={Ic.download}
            size={15}
            color="var(--accent)"
            onClick={() => setModal({ kind: "updateAvailable", version: update })}
          />
        </Tooltip>
      )}
      <IconBtn icon={Ic.gitHub} size={15} onClick={() => setModal({ kind: "developer" })} />
      <Tooltip message="Report an issue">
        <IconBtn icon={Ic.bug} size={15} onClick={() => void Platform.openUrl(IssueReport.url())} />
      </Tooltip>
    </div>
  );
}
