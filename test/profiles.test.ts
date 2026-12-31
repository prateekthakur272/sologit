// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  countReposByProfile,
  draftFromIdentity,
  extractSshKeyPath,
  getRepoProfileStatus,
  identityMatchesProfile,
  validateEmail,
  validateProfileDraft,
} from "@/features/profiles/profileUtils";
import type { RepoIdentityDto } from "@/ipc/git";
import type { GitProfile } from "@/shared/lib/model";
import { AppStore } from "@/shared/lib/storage";
import { useAppStore } from "@/state/appStore";

const disk = vi.hoisted(() => ({ files: {} as Record<string, string> }));
vi.mock("@tauri-apps/api/core", () => ({
  Channel: class {},
  invoke: async (cmd: string, args?: { name?: string; text?: string }) => {
    if (cmd === "load_data") return { ...disk.files };
    if (cmd === "save_data") disk.files[args!.name!] = args!.text!;
    return null;
  },
}));

const workProfile: GitProfile = {
  id: "p-work",
  label: "Work",
  name: "Ada Lovelace",
  email: "ada@acme.dev",
  sshKeyPath: "~/.ssh/id_ed25519_work",
  signingKey: "ABCD1234",
  signingFormat: "openpgp",
  isDefault: true,
};

const personalProfile: GitProfile = {
  id: "p-personal",
  label: "Personal",
  name: "Ada",
  email: "ada@home.dev",
  sshKeyPath: "",
};

const baseIdentity: RepoIdentityDto = {
  name: "Ada Lovelace",
  email: "ada@acme.dev",
  sshCommand: "ssh -i '/Users/ada/.ssh/id_ed25519_work' -o IdentitiesOnly=yes",
  signingKey: "ABCD1234",
  gpgFormat: "openpgp",
  gpgSign: true,
  isLocal: true,
};

beforeEach(async () => {
  disk.files = {};
  await AppStore.load();
  useAppStore.getState().reloadFromStorage();
});

describe("profileUtils", () => {
  it("validates email addresses and profile drafts", () => {
    expect(validateEmail("ada@acme.dev")).toBeUndefined();
    expect(validateEmail("ada@localhost")).toBeUndefined();
    expect(validateEmail("not-an-email")).toBeTruthy();
    expect(validateEmail("ada@nodot")).toBeTruthy();
    expect(validateEmail("ada @acme.dev")).toBeTruthy();

    const dup = validateProfileDraft(
      {
        label: "work",
        name: "Someone",
        email: "s@example.com",
        sshKeyPath: "",
        signingKey: "",
        signingFormat: "openpgp",
        isDefault: false,
      },
      [workProfile],
    );
    expect(dup.valid).toBe(false);
    expect(dup.errors.label).toContain("already exists");

    // Editing the same profile keeps its label valid
    const editingSelf = validateProfileDraft(
      {
        label: "Work",
        name: "Ada Lovelace",
        email: "ada@acme.dev",
        sshKeyPath: "~/.ssh/id_ed25519_work",
        signingKey: "",
        signingFormat: "openpgp",
        isDefault: false,
      },
      [workProfile],
      workProfile.id,
    );
    expect(editingSelf.valid).toBe(true);

    const badKey = validateProfileDraft({
      label: "OSS",
      name: "Ada",
      email: "ada@oss.org",
      sshKeyPath: "/tmp/$(whoami)/key",
      signingKey: "",
      signingFormat: "openpgp",
      isDefault: false,
    });
    expect(badKey.valid).toBe(false);
    expect(badKey.errors.sshKeyPath).toBeTruthy();
  });

  it("extracts SSH key paths and detects profile match vs drift", () => {
    expect(extractSshKeyPath("ssh -i '/Users/ada/my key/id_ed25519' -o IdentitiesOnly=yes")).toBe("/Users/ada/my key/id_ed25519");
    expect(extractSshKeyPath('ssh -i "/Users/ada/.ssh/id_rsa" -o IdentitiesOnly=yes')).toBe("/Users/ada/.ssh/id_rsa");
    expect(extractSshKeyPath("")).toBe("");

    expect(identityMatchesProfile(baseIdentity, workProfile)).toBe(true);
    expect(getRepoProfileStatus(baseIdentity, workProfile)).toBe("matched");
    expect(getRepoProfileStatus(baseIdentity, null)).toBe("unassigned");

    const driftedEmail = { ...baseIdentity, email: "other@acme.dev" };
    expect(getRepoProfileStatus(driftedEmail, workProfile)).toBe("drifted");

    const driftedSigning = { ...baseIdentity, gpgSign: false };
    expect(getRepoProfileStatus(driftedSigning, workProfile)).toBe("drifted");

    expect(draftFromIdentity(baseIdentity, "Imported Work")).toEqual({
      label: "Imported Work",
      name: "Ada Lovelace",
      email: "ada@acme.dev",
      sshKeyPath: "/Users/ada/.ssh/id_ed25519_work",
      signingKey: "ABCD1234",
      signingFormat: "openpgp",
      isDefault: false,
    });

    expect(countReposByProfile({ "/r1": "p-work", "/r2": "p-work", "/r3": "p-personal" })).toEqual({
      "p-work": 2,
      "p-personal": 1,
    });
  });
});

describe("profile storage and store", () => {
  it("loads legacy profiles cleanly, dedupes IDs, and keeps a single default", async () => {
    disk.files["profiles.json"] = JSON.stringify([
      { id: "same", label: "Work", name: "Ada", email: "ada@work.dev", sshKeyPath: "", isDefault: true },
      { id: "same", label: "Personal", name: "Ada", email: "ada@home.dev", isDefault: true },
    ]);
    await AppStore.load();
    const loaded = AppStore.loadProfiles();
    expect(loaded).toHaveLength(2);
    expect(loaded[0].id).not.toBe(loaded[1].id);
    expect(loaded.filter((p) => p.isDefault)).toHaveLength(1);
    expect(loaded[0].isDefault).toBe(true);
  });

  it("supports add, update, setDefault, and remove with repo link cleanup", () => {
    const store = useAppStore.getState();
    store.addProfile(workProfile);
    store.addProfile(personalProfile);
    store.assignProfileToRepo("/repo/app", workProfile.id);

    store.updateProfile({ ...workProfile, label: "Acme Work", name: "Ada L." });
    expect(useAppStore.getState().profiles.find((p) => p.id === workProfile.id)?.label).toBe("Acme Work");
    expect(useAppStore.getState().repoProfiles["/repo/app"]).toBe(workProfile.id);

    store.setDefaultProfile(personalProfile.id);
    expect(useAppStore.getState().profiles.find((p) => p.id === personalProfile.id)?.isDefault).toBe(true);
    expect(useAppStore.getState().profiles.find((p) => p.id === workProfile.id)?.isDefault).toBeUndefined();

    store.removeProfile(workProfile.id);
    expect(useAppStore.getState().repoProfiles["/repo/app"]).toBeUndefined();
  });
});
