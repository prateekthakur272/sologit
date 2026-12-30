/** `n` logical px of text, following the font-size preference. */
export const ts = (n: number) => `calc(${n}px * var(--ts))`;

/** `color` at opacity `a` (0..1). */
export const alpha = (color: string, a: number) => `color-mix(in srgb, ${color} ${a * 100}%, transparent)`;

/** A 1px border drawn inside the box, without taking layout space. */
export const innerBorder = (color = "var(--border)") => `inset 0 0 0 1px ${color}`;

/** A 1px line along the bottom edge, drawn behind the children. */
export const bottomBorder = (color = "var(--border)") => `inset 0 -1px 0 ${color}`;

/** Colour used for a git file status letter (A/M/D/?/R/C/U). */
export function gitStatusColor(status: string): string {
  switch (status.toUpperCase()) {
    case "A":
      return "var(--ok)";
    case "M":
      return "var(--warn)";
    case "D":
      return "var(--err)";
    case "?":
      return "var(--git-untracked)";
    case "R":
    case "C":
      return "var(--git-renamed)";
    case "U":
      return "var(--git-conflict)";
    default:
      return "var(--muted)";
  }
}
