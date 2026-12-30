import { THEME_MODES } from "@/shared/lib/model";
import { useAppState } from "@/state/context";
import { ChoiceChip } from "../ChoiceChip";
import { ChoiceGroup } from "../ChoiceGroup";
import { StepHeading } from "../StepHeading";
import styles from "./AppearanceStep.module.css";

export function AppearanceStep() {
  const state = useAppState();
  const cur = state.settings;
  return (
    <div className={styles.step}>
      <StepHeading
        title="Appearance & Layout"
        subtitle="Pick your defaults. Changes apply live and can be adjusted anytime in Preferences."
      />
      <ChoiceGroup label="THEME">
        {THEME_MODES.map((m) => (
          <ChoiceChip key={m.id} label={m.label} selected={cur.theme === m.id} onTap={() => state.updateSettings({ theme: m.id })} />
        ))}
      </ChoiceGroup>
      <ChoiceGroup label="CHANGES VIEW">
        <ChoiceChip
          label="List (Flat paths)"
          selected={!cur.changesTreeMode}
          onTap={() => state.updateSettings({ changesTreeMode: false })}
        />
        <ChoiceChip
          label="Tree (Compacted dirs)"
          selected={cur.changesTreeMode}
          onTap={() => state.updateSettings({ changesTreeMode: true })}
        />
      </ChoiceGroup>
      <ChoiceGroup label="DIFF LAYOUT">
        <ChoiceChip label="Unified" selected={!cur.diffSideBySide} onTap={() => state.updateSettings({ diffSideBySide: false })} />
        <ChoiceChip label="Side by Side" selected={cur.diffSideBySide} onTap={() => state.updateSettings({ diffSideBySide: true })} />
      </ChoiceGroup>
    </div>
  );
}
