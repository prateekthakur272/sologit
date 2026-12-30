import { cx } from "@/shared/lib/css";
import { Ico, type IconData } from "@/shared/theme/icons";
import styles from "./NavItem.module.css";

export function NavItem({ label, icon, selected, onClick }: { label: string; icon: IconData; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={selected ? "page" : undefined}
      className={cx("row", styles.item, selected && styles.selected)}
    >
      <Ico icon={icon} size={16} tint={selected ? "var(--primary)" : "var(--on-surface-variant)"} />
      <span className={styles.label}>{label}</span>
    </button>
  );
}
