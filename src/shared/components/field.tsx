import type { CSSProperties, Ref } from "react";
import { alpha, ts } from "@/shared/theme/theme";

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
  style?: CSSProperties;
}

/** Single-line text field. */
export function Field({ value, onChange, placeholder = "", mono, password, bordered = true, onEnter, inputRef, autoFocus, style }: FieldProps) {
  return (
    <label
      className="row"
      style={{
        minHeight: 28,
        padding: "0 8px",
        borderRadius: 5,
        overflow: "hidden",
        cursor: "text",
        background: bordered ? "var(--field)" : "transparent",
        boxShadow: bordered ? "inset 0 0 0 1px var(--border)" : undefined,
        alignSelf: "stretch",
        ...style,
      }}
    >
      <input
        ref={inputRef}
        className="field-input"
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
        style={{
          width: "100%",
          minWidth: 0,
          color: "var(--text)",
          fontSize: ts(13),
          lineHeight: ts(18),
          letterSpacing: 0.5,
          fontFamily: mono ? "var(--mono)" : undefined,
          ["--placeholder" as string]: alpha("var(--muted)", 0.7),
        }}
      />
    </label>
  );
}
