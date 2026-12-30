import { useProfileDraft } from "@/features/profiles/useProfileDraft";
import { Btn } from "@/shared/components/buttons";
import type { AppState } from "@/state/appState";
import { AddProfileForm } from "../AddProfileForm";
import type { Pref } from "../sections";

/** The saved profiles, followed by the form for a new one. */
export function useProfilePrefs(state: AppState): Pref[] {
  const form = useProfileDraft();
  const add = () => {
    state.addProfile(form.build(`${Date.now() * 1000}`));
    form.clear();
  };
  return [
    ...state.profiles.map((profile): Pref => ({
      section: "Profiles",
      title: `${profile.label}  (${profile.name})`,
      control: <Btn label="Remove" danger onClick={() => state.removeProfile(profile.id)} />,
      desc: profile.sshKeyPath ? `${profile.email}  ·  SSH: ${profile.sshKeyPath}` : profile.email,
    })),
    {
      section: "Profiles",
      title: "Add profile",
      control: <AddProfileForm form={form} onAdd={add} />,
      desc: "Stored locally in ~/.sologit/profiles.json.",
    },
  ];
}
