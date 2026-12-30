import { confirmRemoveRepository } from "@/features/actions/repository";
import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { clip } from "@/shared/components/dropdown";
import { HoverRow } from "@/shared/components/surfaces";
import type { RepoRef } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppStore } from "@/state/appStore";
import { cx } from "@/shared/lib/css";
import styles from "./RepoRow.module.css";

export function RepoRow({ r, active, onClose }: { r: RepoRef; active: boolean; onClose: () => void }) {
  const selectRepository = useAppStore((s) => s.selectRepository);
  return (
    <HoverRow
      selected={active}
      onClick={() => {
        onClose();
        selectRepository(r.path);
      }}
      className={cx("row", styles.row)}
    >
      {(hov) => (
        <>
          <Ico icon={Ic.folder} size={14} tint={active ? "var(--accent)" : "var(--muted)"} />
          <div className="col grow">
            <span className={cx(clip, styles.name, active && styles.active)}>{r.name}</span>
            <span className={cx(clip, styles.path)}>{r.path}</span>
          </div>
          {hov ? (
            <div className={cx("row shrink0", styles.actions)}>
              <Tooltip message={Platform.isMac ? "Reveal in Finder" : "Show in File Manager"}>
                <IconBtn icon={Ic.reveal} size={13} color="var(--muted)" onClick={() => (onClose(), void Platform.reveal(r.path))} />
              </Tooltip>
              <Tooltip message="Remove from SoloGit">
                <IconBtn
                  icon={Ic.delete}
                  size={13}
                  color="var(--err)"
                  onClick={() => {
                    onClose();
                    confirmRemoveRepository(r);
                  }}
                />
              </Tooltip>
            </div>
          ) : (
            active && <Ico icon={Ic.check} size={14} tint="var(--accent)" />
          )}
        </>
      )}
    </HoverRow>
  );
}
