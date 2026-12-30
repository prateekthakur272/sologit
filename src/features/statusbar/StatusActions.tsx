import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { IssueReport, Platform } from "@/shared/lib/platform";
import { Ic } from "@/shared/theme/icons";
import { useAppState } from "@/state/context";
import { cx } from "@/shared/lib/css";
import styles from "./StatusActions.module.css";

/** The icon buttons at the left of the status bar. */
export function StatusActions() {
  const state = useAppState();
  const update = state.availableUpdate;
  return (
    <div className={cx("row shrink0", styles.actions)}>
      <IconBtn
        icon={Ic.sidebar}
        size={15}
        color={state.sidebarVisible ? "var(--accent)" : "var(--muted)"}
        onClick={() => state.toggleSidebar()}
      />
      <IconBtn icon={Ic.settings} size={15} onClick={() => state.openPreferences()} />
      {update !== null && (
        <Tooltip message={`Update available: ${update} — click to download`}>
          <IconBtn
            icon={Ic.download}
            size={15}
            color="var(--accent)"
            onClick={() => (state.modal = { kind: "updateAvailable", version: update })}
          />
        </Tooltip>
      )}
      <IconBtn icon={Ic.gitHub} size={15} onClick={() => (state.modal = { kind: "developer" })} />
      <Tooltip message="Report an issue">
        <IconBtn icon={Ic.bug} size={15} onClick={() => void Platform.openUrl(IssueReport.url())} />
      </Tooltip>
    </div>
  );
}
