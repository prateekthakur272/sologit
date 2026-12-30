import { T } from "@/shared/components/text";
import styles from "./StepHeading.module.css";

export const StepHeading = ({ title, subtitle }: { title: string; subtitle: string }) => (
  <div className={styles.heading}>
    <T text={title} size={15} weight={700} />
    <T text={subtitle} size={12} color="var(--muted)" />
  </div>
);
