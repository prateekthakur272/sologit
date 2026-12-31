import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { hasRepo, report } from "./report";

/** Prompts for a tag name and runs `run` with it, ignoring blank input. */
function promptTagName(title: string, label: string, confirm: string, run: (name: string) => Promise<void>) {
  useUiStore.getState().prompt({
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
export function promptCreateTag(target?: string) {
  if (!hasRepo()) return;
  const label = target !== undefined ? `Tag name for ${target.slice(0, 7)}` : "Tag name (at HEAD)";
  promptTagName("Create Tag", label, "Create Tag", async (name) =>
    report(await useRepoStore.getState().createTag(name, { target: target ?? null }), `Created tag "${name}"`, "Tag creation failed"),
  );
}

export function promptDeleteTag() {
  if (!hasRepo()) return;
  promptTagName("Delete Tag", "Local tag name to delete", "Delete", async (name) =>
    report(await useRepoStore.getState().deleteTag(name), `Deleted tag "${name}"`, "Delete tag failed"),
  );
}

export function promptPushTag() {
  if (!hasRepo()) return;
  promptTagName("Push Tag", "Tag name to push to origin", "Push Tag", async (name) => {
    const msg = await useRepoStore.getState().pushTag(name);
    useUiStore.getState().showToast(msg ?? useRepoStore.getState().error ?? "Push tag failed", {
      tone: msg !== null ? "success" : "error",
    });
  });
}
