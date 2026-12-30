/** Helpers for CSS Modules. Styles live in `.module.css` files; only values known at run time come from here. */
import type { CSSProperties } from "react";

/** Joins class names, skipping the falsy ones. */
export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** Passes run-time values to a stylesheet as custom properties. Lengths need their unit. */
export const cssVars = (vars: Record<`--${string}`, string | number | undefined>) => vars as CSSProperties;
