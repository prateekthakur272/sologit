import type { DiffLineDto, DiffResultDto } from "@/ipc/git";

export type Row = { header: string } | { header: null; left: DiffLineDto | null; right: DiffLineDto | null };

export function flattenUnified(d: DiffResultDto): Row[] {
  return d.hunks.flatMap((h): Row[] => [{ header: h.header }, ...h.lines.map((l): Row => ({ header: null, left: l, right: null }))]);
}

export function flattenSideBySide(d: DiffResultDto): Row[] {
  const out: Row[] = [];
  const line = (left: DiffLineDto | null, right: DiffLineDto | null) => out.push({ header: null, left, right });
  for (const h of d.hunks) {
    out.push({ header: h.header });
    const lines = h.lines;
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (l.kind === "context" || l.kind === "header") {
        line(l, l);
        i++;
      } else if (l.kind === "deleted") {
        const next = lines[i + 1];
        if (next?.kind === "added") {
          line(l, next);
          i += 2;
        } else {
          line(l, null);
          i++;
        }
      } else {
        line(null, l);
        i++;
      }
    }
  }
  return out;
}
