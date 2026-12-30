import { Tooltip } from "@/shared/components/Tooltip";
import { Clickable } from "@/shared/components/modifiers";
import { Bar } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { useAppState, useRepo } from "@/state/context";
import { PaletteHint } from "./PaletteHint";
import { StatusActions } from "./StatusActions";
import { useProfileSwitcher } from "./useProfileSwitcher";
import styles from "./StatusBar.module.css";

export function StatusBar() {
  const state = useAppState();
  const repo = useRepo();
  const switchProfile = useProfileSwitcher();
  const info = repo.snapshot?.info;
  const id = repo.identity;
  const identity = id && id.email ? `${id.name} <${id.email}>` : "No identity";

  return (
    <Bar rule="shadow-top" className={styles.bar}>
      <StatusActions />
      {info ? (
        <>
          <Tooltip message="Show working tree changes (⌘1)">
            <Clickable pointer onClick={() => repo.setCenterTab("Changes")}>
              <T
                text={`${repo.snapshot?.stagedCount ?? 0} staged · ${repo.snapshot?.unstagedCount ?? 0} unstaged`}
                size={11}
                color="var(--muted)"
                softWrap={false}
              />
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
          {repo.gitVersion !== null && <T text={repo.gitVersion} size={11} color="var(--muted)" mono softWrap={false} />}
          <div className="grow" />
        </>
      )}
      <PaletteHint onClick={() => state.togglePalette()} />
    </Bar>
  );
}
