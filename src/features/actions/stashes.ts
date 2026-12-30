import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { hasRepo, report } from "./report";

export function promptStashChanges(state: AppState, repo: RepoController) {
  if (!hasRepo(repo)) return;
  state.prompt({
    title: "Stash Changes",
    label: "Stash message (optional)",
    confirm: "Stash",
    onOk: async (message) => report(state, repo, await repo.pushStash({ message: message.trim() }), "Changes stashed", "Stash failed"),
  });
}

export function promptStashToBranch(state: AppState, repo: RepoController, reference: string) {
  if (!hasRepo(repo)) return;
  state.prompt({
    title: "Branch from Stash",
    label: `New branch name for ${reference}`,
    confirm: "Create Branch",
    onOk: async (value) => {
      const name = value.trim();
      if (!name) return;
      const ok = await repo.stashToBranch(name, reference);
      report(state, repo, ok, `Created branch "${name}" from ${reference}`, "Failed to create branch from stash");
    },
  });
}

export async function applyStash(state: AppState, repo: RepoController, reference: string) {
  if (await repo.applyStash(reference)) state.showToast(`Applied ${reference}`);
}

export async function popStash(state: AppState, repo: RepoController, reference: string) {
  if (await repo.popStash(reference)) state.showToast(`Popped ${reference}`);
}

export function confirmDropStash(state: AppState, repo: RepoController, reference: string) {
  state.confirm({
    title: "Drop Stash",
    message: `Permanently drop ${reference}?`,
    confirm: "Drop",
    onOk: () => void repo.dropStash(reference).then((ok) => ok && state.showToast(`Dropped ${reference}`)),
  });
}
