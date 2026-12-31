import type { MouseEvent } from "react";
import { applyProfile, clearRepoProfile } from "@/features/actions/profiles";
import { reportError } from "@/features/actions/report";
import { getRepoProfileStatus, identityMatchesProfile } from "@/features/profiles/profileUtils";
import { PopupRow, rectOf, showAnchoredPopup } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";

/** Opens the list of profiles beside the clicked element with active/drift indicators and quick actions. */
export function useProfileSwitcher() {
  return async (e: MouseEvent) => {
    const app = useAppStore.getState();
    const repo = useRepoStore.getState();
    const ui = useUiStore.getState();
    const profiles = app.profiles;
    const identity = repo.identity;
    const assignedId = repo.activePath ? (app.repoProfiles[repo.activePath] ?? null) : null;
    const assignedProfile = assignedId ? (profiles.find((p) => p.id === assignedId) ?? null) : null;
    const status = getRepoProfileStatus(identity, assignedProfile);
    const manage = () => ui.openPreferences("Profiles");

    if (!profiles.length && !identity?.isLocal) return manage();

    const picked = await showAnchoredPopup<string>({
      anchor: rectOf(e.currentTarget),
      builder: (close) => (
        <>
          {status === "drifted" && assignedProfile && (
            <PopupRow onClick={() => close(`__reapply__:${assignedProfile.id}`)}>
              <Ico icon={Ic.warning} size={14} tint="var(--warn)" />
              <div className="col grow">
                <T text={`Re-apply "${assignedProfile.label}"`} size={12} weight={600} color="var(--warn)" />
                <T text="Local .git/config drifted from assigned profile" size={11} color="var(--muted)" />
              </div>
            </PopupRow>
          )}
          {profiles.map((p) => {
            const matched = identityMatchesProfile(identity, p);
            const assignedDrifted = p.id === assignedId && status === "drifted";
            const meta = [
              `${p.name} <${p.email}>`,
              p.sshKeyPath ? "SSH" : null,
              p.signingKey ? "Signed" : null,
              p.isDefault ? "Default" : null,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <PopupRow key={p.id} onClick={() => close(p.id)}>
                <div className="col grow">
                  <T text={p.label} size={12} weight={600} />
                  <T text={meta} size={11} color="var(--muted)" />
                </div>
                {matched ? (
                  <Ico icon={Ic.check} size={14} tint="var(--ok)" />
                ) : assignedDrifted ? (
                  <Ico icon={Ic.warning} size={14} tint="var(--warn)" />
                ) : null}
              </PopupRow>
            );
          })}
          {identity?.isLocal && (
            <PopupRow onClick={() => close("__clear__")}>
              <T text="Use global Git config" size={11.5} color="var(--on-surface-variant)" />
            </PopupRow>
          )}
          <PopupRow onClick={() => close("__manage__")}>
            <T text="Manage Profiles…" size={11.5} color="var(--accent)" />
          </PopupRow>
        </>
      ),
    });

    if (picked === "__manage__") return manage();
    if (picked === "__clear__") {
      if (await clearRepoProfile()) ui.showToast("Cleared local identity — using global Git config");
      else reportError();
      return;
    }
    if (picked?.startsWith("__reapply__:")) {
      const target = profiles.find((p) => p.id === picked.slice("__reapply__:".length));
      if (!target) return;
      if (await applyProfile(target)) ui.showToast(`Re-applied profile "${target.label}"`);
      else reportError();
      return;
    }
    const prof = profiles.find((p) => p.id === picked);
    if (!prof) return;
    if (await applyProfile(prof)) ui.showToast(`Applied profile "${prof.label}" to repo`);
    else reportError();
  };
}
