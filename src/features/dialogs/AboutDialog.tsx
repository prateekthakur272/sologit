import { Btn } from "@/shared/components/buttons";
import { ModalBox } from "@/shared/components/layout";
import { Spacer } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppState } from "@/state/context";
import { cx } from "@/shared/lib/css";
import styles from "./AboutDialog.module.css";

export function AboutDialog() {
  const state = useAppState();
  return (
    <ModalBox
      title={`About ${AppConfig.NAME}`}
      onClose={() => state.closeModal()}
      width={440}
      actions={<Btn label="Close" onClick={() => state.closeModal()} primary />}
    >
      <div className={cx("col", styles.body)}>
        <Ico icon={Ic.logo} tint="var(--accent)" size={56} />
        <T text={AppConfig.NAME} size={22} weight={700} />
        <T text={`Version ${AppMetadata.version}`} color="var(--muted)" size={12} />
        <T text={`by ${AppConfig.VENDOR}`} color="var(--muted)" size={12} />
        <Spacer height={6} />
        <div className={styles.tagline}>
          <T text={AppConfig.TAGLINE} color="var(--muted)" size={12} align="center" />
        </div>
        <Spacer height={6} />
        <T text={`Data stored locally in ${AppMetadata.host.dataDir}`} color="var(--muted)" size={11} mono align="center" />
      </div>
    </ModalBox>
  );
}
