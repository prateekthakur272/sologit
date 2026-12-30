import { Tooltip } from "@/shared/components/Tooltip";
import { Clickable } from "@/shared/components/modifiers";
import { Bar } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { PaletteHint } from "./PaletteHint";
import { StatusActions } from "./StatusActions";
import { useProfileSwitcher } from "./useProfileSwitcher";
import styles from "./StatusBar.module.css";

export function StatusBar() {
  const togglePalette = useUiStore((s) => s.togglePalette);
  const hasInfo = useRepoStore((s) => s.snapshot?.info !== undefined);
  const stagedCount = useRepoStore((s) => s.snapshot?.stagedCount ?? 0);
  const unstagedCount = useRepoStore((s) => s.snapshot?.unstagedCount ?? 0);
  const gitVersion = useRepoStore((s) => s.gitVersion);
  const id = useRepoStore((s) => s.identity);
  const setCenterTab = useRepoStore((s) => s.setCenterTab);
  const switchProfile = useProfileSwitcher();
  const identity = id && id.email ? `${id.name} <${id.email}>` : "No identity";

  return (
    <Bar rule="shadow-top" className={styles.bar}>
      <StatusActions />
      {hasInfo ? (
        <>
          <Tooltip message="Show working tree changes (⌘1)">
            <Clickable pointer onClick={() => setCenterTab("Changes")}>
              <T text={`${stagedCount} staged · ${unstagedCount} unstaged`} size={11} color="var(--muted)" softWrap={false} />
            </Clickable>
          </Tooltip>
          <div className="row grow">
            <Tooltip message="Switch local repo profile (.git/config)">
              <Clickable pointer onClick={switchProfile} className={styles.identity}>
                <T text={identity} size={11} color="var(--accent)" mono maxLines={1} ellipsis />
              </Clickable>
            </Tooltip>
          </div>
        </>
      ) : (
        <>
          {gitVersion !== null && <T text={gitVersion} size={11} color="var(--muted)" mono softWrap={false} />}
          <div className="grow" />
        </>
      )}
      <PaletteHint onClick={togglePalette} />
    </Bar>
  );
}
