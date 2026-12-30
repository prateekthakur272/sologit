import type { GitProfile } from "@/shared/lib/model";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

/** Writes a profile's identity to the open repository and remembers the pairing. */
export async function applyProfile(state: AppState, repo: RepoController, profile: GitProfile): Promise<boolean> {
  const ok = await repo.applyIdentity({ name: profile.name, email: profile.email, sshKeyPath: profile.sshKeyPath });
  if (ok) state.assignProfileToRepo(repo.activePath!, profile.id);
  return ok;
}
