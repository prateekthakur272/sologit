import { T } from "@/shared/components/text";
import { Ico, type IconData } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import styles from "./FeatureBullet.module.css";

export const FeatureBullet = ({ icon, text }: { icon: IconData; text: string }) => (
  <div className={cx("row", styles.bullet)}>
    <Ico icon={icon} size={14} tint="var(--accent)" />
    <div className="grow">
      <T text={text} size={12} />
    </div>
  </div>
);
