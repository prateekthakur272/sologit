import { Clickable } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import styles from "./NavItem.module.css";

export function NavItem({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <Clickable onClick={onClick} pointer radius={7}>
      <div className={cx(styles.item, selected && styles.selected)}>
        <T text={label} color={selected ? "var(--accent)" : "var(--text)"} weight={selected ? 600 : undefined} />
      </div>
    </Clickable>
  );
}
