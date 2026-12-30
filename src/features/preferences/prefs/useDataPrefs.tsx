import { useState } from "react";
import { Btn } from "@/shared/components/buttons";
import { AppMetadata } from "@/shared/lib/config";
import { DEFAULT_SETTINGS } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import type { AppState } from "@/state/appState";
import { ResetControl } from "../ResetControl";
import type { Pref } from "../sections";

export function useDataPrefs(state: AppState): Pref[] {
  const [confirming, setConfirming] = useState(false);
  const dataDir = AppMetadata.host.dataDir;
  const reset = () => {
    state.updateSettings({ ...DEFAULT_SETTINGS });
    setConfirming(false);
    state.showToast("Preferences reset to defaults");
  };
  return [
    {
      section: "Data",
      title: "Storage location",
      control: <Btn label={Platform.revealLabel} onClick={() => void Platform.reveal(dataDir)} />,
      desc: dataDir,
      mono: true,
    },
    {
      section: "Data",
      title: "Reset preferences",
      control: <ResetControl confirming={confirming} onConfirming={setConfirming} onReset={reset} />,
      desc: "Restore every setting to its default. Your saved repositories are not touched.",
    },
  ];
}
