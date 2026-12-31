import { getRepoProfileStatus } from "@/features/profiles/profileUtils";
import { Tooltip } from "@/shared/components/Tooltip";
import { Clickable } from "@/shared/components/modifiers";
import { Bar } from "@/shared/components/surfaces";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { PaletteHint } from "./PaletteHint";
import { StatusActions } from "./StatusActions";
import { useProfileSwitcher } from "./useProfileSwitcher";
import styles from "./StatusBar.module.css";

export function StatusBar() {
  const togglePalette = useUiStore((s) => s.togglePalette);
  const hasInfo = useRepoStore((s) => s.snapshot?.info !== undefined);
  const activePath = useRepoStore((s) => s.activePath);
  const stagedCount = useRepoStore((s) => s.snapshot?.stagedCount ?? 0);
  const unstagedCount = useRepoStore((s) => s.snapshot?.unstagedCount ?? 0);
  const gitVersion = useRepoStore((s) => s.gitVersion);
  const id = useRepoStore((s) => s.identity);
  const setCenterTab = useRepoStore((s) => s.setCenterTab);
  const profiles = useAppStore((s) => s.profiles);
  const repoProfiles = useAppStore((s) => s.repoProfiles);
  const switchProfile = useProfileSwitcher();

  const assignedId = activePath ? (repoProfiles[activePath] ?? null) : null;
  const assignedProfile = assignedId ? (profiles.find((p) => p.id === assignedId) ?? null) : null;
  const profileStatus = getRepoProfileStatus(id, assignedProfile);
  const drifted = profileStatus === "drifted";
  const identity = id && id.email ? `${id.name} <${id.email}>` : "No identity";
  const hasSsh = Boolean(id?.sshCommand);
  const hasSign = Boolean(id?.gpgSign && id.signingKey);

  const tooltip =
    drifted && assignedProfile
      ? `Profile "${assignedProfile.label}" has drifted from .git/config — click to re-apply or switch`
      : assignedProfile
        ? `Active profile: ${assignedProfile.label} — click to switch (.git/config)`
        : "Switch local repo profile (.git/config)";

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
            <Tooltip message={tooltip}>
              <Clickable pointer onClick={switchProfile} className={cx("row", styles.identity)}>
                {drifted && <Ico icon={Ic.warning} size={12} tint="var(--warn)" />}
                <T text={identity} size={11} color={drifted ? "var(--warn)" : "var(--accent)"} mono maxLines={1} ellipsis />
                {hasSsh && <Ico icon={Ic.key} size={11} tint="var(--muted)" />}
                {hasSign && <Ico icon={Ic.shield} size={11} tint="var(--muted)" />}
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
