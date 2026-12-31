import { Btn } from "@/shared/components/buttons";
import { useAppStore } from "@/state/appStore";
import type { Pref } from "../sections";

/** Search index entries for saved profiles (full CRUD with confirmation lives in `ProfilesPanel`). */
export function useProfilePrefs(onOpenProfiles: () => void): Pref[] {
  const profiles = useAppStore((s) => s.profiles);
  return [
    ...profiles.map((profile): Pref => {
      const details = [
        profile.email,
        profile.sshKeyPath ? `SSH: ${profile.sshKeyPath}` : null,
        profile.signingKey ? `Signing (${profile.signingFormat === "ssh" ? "SSH" : "OpenPGP"}): ${profile.signingKey}` : null,
        profile.isDefault ? "Default" : null,
      ]
        .filter(Boolean)
        .join("  ·  ");
      return {
        section: "Profiles",
        title: `${profile.label}  (${profile.name})`,
        control: <Btn label="Manage" onClick={onOpenProfiles} />,
        desc: details,
      };
    }),
    {
      section: "Profiles",
      title: "Manage Git profiles",
      control: <Btn label="Open Profiles" primary onClick={onOpenProfiles} />,
      desc: "Add, edit, set default, configure SSH keys and commit signing. Stored in ~/.sologit/profiles.json.",
    },
  ];
}
