import { Btn } from "@/shared/components/buttons";
import { ModalBox } from "@/shared/components/layout";
import { T } from "@/shared/components/text";
import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { Platform } from "@/shared/lib/platform";
import { UpdateChecker } from "@/shared/lib/update";
import { Ic, Ico } from "@/shared/theme/icons";
import { useUiStore } from "@/state/uiStore";
import { cx } from "@/shared/lib/css";
import styles from "./UpdateAvailableDialog.module.css";

export function UpdateAvailableDialog({ version }: { version: string }) {
  const closeModal = useUiStore((s) => s.closeModal);
  const setAvailableUpdate = useUiStore((s) => s.setAvailableUpdate);
  const dismiss = () => {
    closeModal();
    UpdateChecker.dismissVersion(version);
  };
  return (
    <ModalBox
      title="Update Available"
      onClose={dismiss}
      width={420}
      actions={
        <>
          <Btn label="Later" onClick={dismiss} />
          <Btn
            label={`Download ${version}`}
            primary
            onClick={() => {
              closeModal();
              setAvailableUpdate(null);
              void Platform.openUrl(AppConfig.RELEASES_URL);
            }}
          />
        </>
      }
    >
      <div className={cx("row", styles.body)}>
        <Ico icon={Ic.logo} tint="var(--accent)" size={32} />
        <div className={cx("col grow", styles.text)}>
          <T text={`Version ${version} is now available`} weight={600} />
          <T
            text={`You are running ${AppMetadata.version}. Visit the GitHub releases page to download the latest build.`}
            color="var(--muted)"
            size={12}
          />
        </div>
      </div>
    </ModalBox>
  );
}
