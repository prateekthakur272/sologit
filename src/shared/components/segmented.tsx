import { ts } from "@/shared/theme/theme";
import { Clickable } from "./modifiers";

/** A bordered segmented selector: one option is filled with the accent colour. */
export function Segmented({ options, selected, onSelect }: { options: string[]; selected: string; onSelect: (v: string) => void }) {
  return (
    <div className="row shrink0" style={{ gap: 2, padding: 2, borderRadius: 6, background: "var(--bg)", boxShadow: "inset 0 0 0 1px var(--border)" }}>
      {options.map((o) => (
        <Clickable key={o} onClick={() => onSelect(o)} pointer radius={4}>
          <div className="row" style={{ height: 24, padding: "0 8px", justifyContent: "center", borderRadius: 4, background: o === selected ? "var(--accent)" : "transparent" }}>
            <span style={{ color: o === selected ? "var(--on-accent)" : "var(--text)", fontSize: ts(11.5), lineHeight: 1, fontWeight: 500, whiteSpace: "nowrap" }}>{o}</span>
          </div>
        </Clickable>
      ))}
    </div>
  );
}
