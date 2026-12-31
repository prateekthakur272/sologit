import type { GitProfile } from "@/shared/lib/model";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";

/** Writes a profile's identity (and optional SSH/signing config) to local `.git/config` and remembers the pairing. */
export async function applyProfile(profile: GitProfile): Promise<boolean> {
  const repo = useRepoStore.getState();
  const ok = await repo.applyIdentity({
    name: profile.name,
    email: profile.email,
    sshKeyPath: profile.sshKeyPath,
    signingKey: profile.signingKey ?? null,
    signingFormat: profile.signingFormat ?? null,
  });
  if (ok && repo.activePath) useAppStore.getState().assignProfileToRepo(repo.activePath, profile.id);
  return ok;
}

/** Clears local identity overrides from `.git/config` (falling back to global config) and removes the repo pairing. */
export async function clearRepoProfile(): Promise<boolean> {
  const repo = useRepoStore.getState();
  const ok = await repo.clearIdentity();
  if (ok && repo.activePath) useAppStore.getState().assignProfileToRepo(repo.activePath, null);
  return ok;
}
