import type { MouseEvent } from "react";
import { applyProfile } from "@/features/actions/profiles";
import { PopupRow, rectOf, showAnchoredPopup } from "@/shared/components/popup";
import { T } from "@/shared/components/text";
import { useAppStore } from "@/state/appStore";
import { useUiStore } from "@/state/uiStore";

/** Opens the list of profiles beside the clicked element and applies the one picked. */
export function useProfileSwitcher() {
  return async (e: MouseEvent) => {
    const profiles = useAppStore.getState().profiles;
    const ui = useUiStore.getState();
    const manage = () => ui.openPreferences("Profiles");
    if (!profiles.length) return manage();
    const picked = await showAnchoredPopup<string>({
      anchor: rectOf(e.currentTarget),
      builder: (close) => (
        <>
          {profiles.map((p) => (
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
    const prof = profiles.find((p) => p.id === picked);
    if (!prof) return;
    if (await applyProfile(prof)) ui.showToast(`Applied profile "${prof.label}" to repo`);
  };
}
