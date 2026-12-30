import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";
import { hasRepo, report } from "./report";

/** Prompts for a tag name and runs `run` with it, ignoring blank input. */
function promptTagName(state: AppState, title: string, label: string, confirm: string, run: (name: string) => Promise<void>) {
  state.prompt({
    title,
    label,
    confirm,
    onOk: async (value) => {
      const name = value.trim();
      if (name) await run(name);
    },
  });
}

/** Tags `target`, or HEAD when none is given. */
export function promptCreateTag(state: AppState, repo: RepoController, target?: string) {
  if (!hasRepo(repo)) return;
  const label = target !== undefined ? `Tag name for ${target.slice(0, 7)}` : "Tag name (at HEAD)";
  promptTagName(state, "Create Tag", label, "Create Tag", async (name) =>
    report(state, repo, await repo.createTag(name, { target: target ?? null }), `Created tag "${name}"`, "Tag creation failed"),
  );
}

export function promptDeleteTag(state: AppState, repo: RepoController) {
  if (!hasRepo(repo)) return;
  promptTagName(state, "Delete Tag", "Local tag name to delete", "Delete", async (name) =>
    report(state, repo, await repo.deleteTag(name), `Deleted tag "${name}"`, "Delete tag failed"),
  );
}

export function promptPushTag(state: AppState, repo: RepoController) {
  if (!hasRepo(repo)) return;
  promptTagName(state, "Push Tag", "Tag name to push to origin", "Push Tag", async (name) => {
    const msg = await repo.pushTag(name);
    state.showToast(msg ?? repo.error ?? "Push tag failed");
  });
}
