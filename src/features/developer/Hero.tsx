import { T } from "@/shared/components/text";
import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { Badge } from "./Badge";
import { Tiny } from "./Tiny";
import { cx } from "@/shared/lib/css";
import styles from "./Hero.module.css";

/** Who builds the app: avatar, name, profile link and project badges. */
export function Hero() {
  return (
    <div className={cx("row shrink0", styles.card)}>
      <div className={cx("shrink0", styles.avatarWrap)}>
        <div className={cx("row", styles.avatar)}>
          <Ico icon={Ic.gitHub} tint="var(--text)" size={34} />
        </div>
        <div className={styles.online} />
      </div>
      <div className={cx("col grow", styles.identity)}>
        <div className={cx("row", styles.nameRow)}>
          <T text={AppConfig.VENDOR} size={18} weight={700} />
          <div onClick={() => void Platform.openUrl(AppConfig.DEVELOPER_URL)} className={cx("row", styles.profile)}>
            <Ico icon={Ic.gitHub} tint="var(--accent)" size={11} />
            <Tiny text="@prateekthakur272" size={10.5} color="var(--accent)" />
          </div>
        </div>
        <T text={`Developer of ${AppConfig.NAME}`} size={12} color="var(--muted)" />
        <div className={styles.badges}>
          <Badge label="Public Repo" color="var(--ok)" dot />
          <Badge label={`v${AppMetadata.version}`} color="var(--accent)" />
          <Badge label="Tauri Desktop" color="#54c5f8" />
          <Badge label="Open Source" color="var(--muted)" />
        </div>
      </div>
    </div>
  );
}
