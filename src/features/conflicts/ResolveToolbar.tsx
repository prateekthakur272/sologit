import { Btn } from "@/shared/components/buttons";
import { Bar, Spacer } from "@/shared/components/surfaces";
import { SectionLabel } from "@/shared/components/text";
import styles from "./ResolveToolbar.module.css";

const STRATEGIES = [
  { label: "Smart", id: "smart" },
  { label: "All Ours", id: "ours" },
  { label: "All Theirs", id: "theirs" },
  { label: "Keep Both", id: "both_ours_first" },
];

/** Whole-repository actions: auto-resolve strategies and merge / rebase recovery. */
export function ResolveToolbar({
  enabled,
  onAutoResolveAll,
  onAbortMerge,
  onContinueRebase,
  onAbortRebase,
}: {
  enabled: boolean;
  onAutoResolveAll: (strategy: string) => void;
  onAbortMerge: () => void;
  onContinueRebase: () => void;
  onAbortRebase: () => void;
}) {
  return (
    <Bar rule="shadow" className={styles.toolbar}>
      <div className="shrink0">
        <SectionLabel text="AUTO-RESOLVE" />
      </div>
      {STRATEGIES.map((s) => (
        <Btn key={s.id} label={s.label} primary={s.id === "smart"} enabled={enabled} onClick={() => onAutoResolveAll(s.id)} />
      ))}
      <Spacer width={8} />
      <Btn label="Abort Merge" danger enabled={enabled} onClick={onAbortMerge} />
      <Btn label="Continue Rebase" enabled={enabled} onClick={onContinueRebase} />
      <Btn label="Abort Rebase" danger enabled={enabled} onClick={onAbortRebase} />
    </Bar>
  );
}
