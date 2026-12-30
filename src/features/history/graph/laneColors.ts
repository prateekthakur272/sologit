export const kLaneColorsDark = [
  "#6ee7b7",
  "#60a5fa",
  "#c084fc",
  "#fbbf24",
  "#f87171",
  "#22d3ee",
  "#f472b6",
  "#a3e635",
  "#fb923c",
  "#34d399",
];

export const kLaneColorsLight = [
  "#059669",
  "#2563eb",
  "#7c3aed",
  "#d97706",
  "#dc2626",
  "#0891b2",
  "#db2777",
  "#65a30d",
  "#ea580c",
  "#0d9488",
];

export function laneColor(index: number, { dark = true }: { dark?: boolean } = {}): string {
  const palette = dark ? kLaneColorsDark : kLaneColorsLight;
  return palette[Math.abs(index) % palette.length];
}

/** The same colour, following the theme in effect (see views.css). */
export const laneVar = (index: number) => `var(--lane-${Math.abs(index) % kLaneColorsDark.length})`;
