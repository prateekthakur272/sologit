import { Clickable } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import styles from "./ChoiceChip.module.css";

export const ChoiceChip = ({ label, selected, onTap }: { label: string; selected: boolean; onTap: () => void }) => (
  <Clickable onClick={onTap}>
    <div className={cx(styles.chip, selected && styles.selected)}>
      <T text={label} size={12} weight={selected ? 600 : undefined} color={selected ? "var(--accent)" : "var(--text)"} softWrap={false} />
    </div>
  </Clickable>
);
