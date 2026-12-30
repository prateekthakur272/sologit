import { Divider } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import type { Pref } from "./sections";
import { cx } from "@/shared/lib/css";
import styles from "./SettingsCard.module.css";

/** A rounded group of settings, one row each. */
export function SettingsCard({ items }: { items: Pref[] }) {
  return (
    <div className={cx("shrink0", styles.card)}>
      {items.map((item, i) => (
        <div key={`${item.title}-${i}`}>
          {i > 0 && <Divider />}
          <div className={cx("row", styles.row)}>
            <div className={cx("col grow", styles.text)}>
              <T text={item.title} weight={600} />
              {item.desc?.trim() && <T text={item.desc} color="var(--muted)" size={12} mono={item.mono} />}
            </div>
            {item.control}
          </div>
        </div>
      ))}
    </div>
  );
}
