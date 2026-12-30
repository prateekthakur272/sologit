import type { ReactNode } from "react";
import { SectionLabel } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import styles from "./LabeledField.module.css";

export const LabeledField = ({ label, children, className }: { label: string; children: ReactNode; className?: string }) => (
  <div className={cx(styles.field, className)}>
    <SectionLabel text={label} />
    {children}
  </div>
);
