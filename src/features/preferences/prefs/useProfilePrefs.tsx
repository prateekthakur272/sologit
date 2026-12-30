import { useProfileDraft } from "@/features/profiles/useProfileDraft";
import { Btn } from "@/shared/components/buttons";
import { useAppStore } from "@/state/appStore";
import { AddProfileForm } from "../AddProfileForm";
import type { Pref } from "../sections";

/** The saved profiles, followed by the form for a new one. */
export function useProfilePrefs(): Pref[] {
  const profiles = useAppStore((s) => s.profiles);
  const addProfile = useAppStore((s) => s.addProfile);
  const removeProfile = useAppStore((s) => s.removeProfile);
  const form = useProfileDraft();
  const add = () => {
    addProfile(form.build(`${Date.now() * 1000}`));
    form.clear();
  };
  return [
    ...profiles.map((profile): Pref => ({
      section: "Profiles",
      title: `${profile.label}  (${profile.name})`,
      control: <Btn label="Remove" danger onClick={() => removeProfile(profile.id)} />,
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
