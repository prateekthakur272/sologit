import type { ReactNode } from "react";
import { SectionLabel } from "@/shared/components/text";
import styles from "./ChoiceGroup.module.css";

export const ChoiceGroup = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={styles.group}>
    <SectionLabel text={label} />
    <div className={styles.chips}>{children}</div>
  </div>
);
