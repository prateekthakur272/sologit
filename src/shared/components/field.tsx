import type { Ref } from "react";
import { cx } from "@/shared/lib/css";
import styles from "./field.module.css";

export interface FieldProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
  password?: boolean;
  bordered?: boolean;
  onEnter?: () => void;
  inputRef?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
  className?: string;
}

/** Single-line text field. */
export function Field({
  value,
  onChange,
  placeholder = "",
  mono,
  password,
  bordered = true,
  onEnter,
  inputRef,
  autoFocus,
  className,
}: FieldProps) {
  return (
    <label className={cx("row", styles.field, bordered && styles.bordered, className)}>
      <input
        ref={inputRef}
        className={cx("field-input", styles.input, mono && styles.mono)}
        type={password ? "password" : "text"}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (onEnter && e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.stopPropagation();
            onEnter();
          }
        }}
      />
    </label>
  );
}
