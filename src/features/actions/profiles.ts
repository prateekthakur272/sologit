import type { GitProfile } from "@/shared/lib/model";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";

/** Writes a profile's identity to the open repository and remembers the pairing. */
export async function applyProfile(profile: GitProfile): Promise<boolean> {
  const repo = useRepoStore.getState();
  const ok = await repo.applyIdentity({ name: profile.name, email: profile.email, sshKeyPath: profile.sshKeyPath });
  if (ok && repo.activePath) useAppStore.getState().assignProfileToRepo(repo.activePath, profile.id);
  return ok;
}
