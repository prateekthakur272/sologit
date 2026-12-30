import { THEME_MODES } from "@/shared/lib/model";
import { useAppStore } from "@/state/appStore";
import { ChoiceChip } from "../ChoiceChip";
import { ChoiceGroup } from "../ChoiceGroup";
import { StepHeading } from "../StepHeading";
import styles from "./AppearanceStep.module.css";

export function AppearanceStep() {
  const cur = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  return (
    <div className={styles.step}>
      <StepHeading
        title="Appearance & Layout"
        subtitle="Pick your defaults. Changes apply live and can be adjusted anytime in Preferences."
      />
      <ChoiceGroup label="THEME">
        {THEME_MODES.map((m) => (
          <ChoiceChip key={m.id} label={m.label} selected={cur.theme === m.id} onTap={() => updateSettings({ theme: m.id })} />
        ))}
      </ChoiceGroup>
      <ChoiceGroup label="CHANGES VIEW">
        <ChoiceChip label="List (Flat paths)" selected={!cur.changesTreeMode} onTap={() => updateSettings({ changesTreeMode: false })} />
        <ChoiceChip label="Tree (Compacted dirs)" selected={cur.changesTreeMode} onTap={() => updateSettings({ changesTreeMode: true })} />
      </ChoiceGroup>
      <ChoiceGroup label="DIFF LAYOUT">
        <ChoiceChip label="Unified" selected={!cur.diffSideBySide} onTap={() => updateSettings({ diffSideBySide: false })} />
        <ChoiceChip label="Side by Side" selected={cur.diffSideBySide} onTap={() => updateSettings({ diffSideBySide: true })} />
      </ChoiceGroup>
    </div>
  );
}
