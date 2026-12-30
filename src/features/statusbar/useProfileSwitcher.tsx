import type { MouseEvent } from "react";
import { applyProfile } from "@/features/actions/profiles";
import { PopupRow, rectOf, showAnchoredPopup } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { useAppState, useRepo } from "@/state/context";

/** Opens the list of profiles beside the clicked element and applies the one picked. */
export function useProfileSwitcher() {
  const state = useAppState();
  const repo = useRepo();
  const manage = () => state.openPreferences("Profiles");
  const switchProfile = async (e: MouseEvent) => {
    if (!state.profiles.length) return manage();
    const picked = await showAnchoredPopup<string>({
      anchor: rectOf(e.currentTarget),
      builder: (close) => (
        <>
          {state.profiles.map((p) => (
            <PopupRow key={p.id} onClick={() => close(p.id)}>
              <div className="col">
                <T text={p.label} size={12} weight={600} />
                <T text={`${p.name} <${p.email}>`} size={11} color="var(--muted)" />
              </div>
            </PopupRow>
          ))}
          <PopupRow onClick={() => close("__manage__")}>
            <T text="Manage Profiles…" size={11.5} color="var(--accent)" />
          </PopupRow>
        </>
      ),
    });
    if (picked === "__manage__") return manage();
    const prof = state.profiles.find((p) => p.id === picked);
    if (!prof) return;
    if (await applyProfile(state, repo, prof)) state.showToast(`Applied profile "${prof.label}" to repo`);
  };

  return switchProfile;
}
