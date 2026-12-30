import { useEffect, useRef, useState } from "react";
import { Field } from "@/shared/components/field";
import { Divider } from "@/shared/components/surfaces";
import { SectionLabel, T } from "@/shared/components/text";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { buildCommands } from "./commands";
import { fuzzy } from "./fuzzy";
import { PaletteResult } from "./PaletteResult";
import { cx } from "@/shared/lib/css";
import styles from "./Palette.module.css";

/** Command palette for jumping to repositories, branches, profiles, and Git actions. */
export function Palette() {
  const close = useUiStore((s) => s.closeModal);
  // Subscribe to store slices that change command availability or labels.
  useAppStore((s) => s.repositories);
  useAppStore((s) => s.profiles);
  useAppStore((s) => s.settings);
  useRepoStore((s) => s.activePath);
  useRepoStore((s) => s.snapshot);
  useRepoStore((s) => s.stashes);
  useRepoStore((s) => s.conflictedFiles);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const selected = useRef<HTMLDivElement>(null);
  useEffect(() => input.current?.focus(), []);

  const all = buildCommands();

  const results = q.trim()
    ? all
        .map((c) => [c, fuzzy(q.trim(), `${c.title} ${c.sub}`)] as const)
        .filter(([, score]) => score >= 0)
        .sort((a, b) => b[1] - a[1])
        .map(([c]) => c)
    : all.slice(0, 40);
  const index = results.length ? Math.min(results.length - 1, Math.max(0, sel)) : 0;

  useEffect(() => selected.current?.scrollIntoView({ block: "nearest" }), [index]);

  return (
    <div className={cx("col", styles.scrim)} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        role="dialog"
        aria-label="Command palette"

        className={cx("col", styles.dialog)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setSel(Math.min(index + 1, Math.max(0, results.length - 1)));
          else if (e.key === "ArrowUp") setSel(Math.max(0, index - 1));
          else if (e.key === "Enter") results[index]?.run();
          else if (e.key === "Escape") close();
          else return;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div className={cx("row", styles.search)}>
          <T text="⌘K" color="var(--accent)" mono weight={700} softWrap={false} />
          <div className="grow">
            <Field
              value={q}
              onChange={(value) => {
                setQ(value);
                setSel(0);
              }}
              placeholder="Search repositories or commands…"
              bordered={false}
              inputRef={input}
            />
          </div>
        </div>
        <Divider />
        {!results.length ? (
          <div className={styles.empty}>
            <T text="No matches" color="var(--muted)" />
          </div>
        ) : (
          <div className={styles.results}>
            {results.map((c, i) => (
              <div key={`${c.group}/${c.title}/${c.sub}`} ref={i === index ? selected : undefined}>
                {c.group !== results[i - 1]?.group && (
                  <div className={styles.group}>
                    <SectionLabel text={c.group.toUpperCase()} />
                  </div>
                )}
                <PaletteResult command={c} active={i === index} />
              </div>
            ))}
          </div>
        )}
        <Divider />
        <div className={cx("row", styles.hints)}>
          <T text="↑↓ navigate" color="var(--muted)" size={11} />
          <T text="↵ run" color="var(--muted)" size={11} />
          <T text="esc close" color="var(--muted)" size={11} />
          <div className="grow" />
          <T text={`${results.length} results`} color="var(--muted)" size={11} softWrap={false} />
        </div>
        <div className={styles.outline} />
      </div>
    </div>
  );
}
