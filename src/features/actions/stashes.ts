import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { hasRepo, report } from "./report";

export function promptStashChanges() {
  if (!hasRepo()) return;
  useUiStore.getState().prompt({
    title: "Stash Changes",
    label: "Stash message (optional)",
    confirm: "Stash",
    onOk: async (message) =>
      report(await useRepoStore.getState().pushStash({ message: message.trim() }), "Changes stashed", "Stash failed"),
  });
}

export function promptStashToBranch(reference: string) {
  if (!hasRepo()) return;
  useUiStore.getState().prompt({
    title: "Branch from Stash",
    label: `New branch name for ${reference}`,
    confirm: "Create Branch",
    onOk: async (value) => {
      const name = value.trim();
      if (!name) return;
      const ok = await useRepoStore.getState().stashToBranch(name, reference);
      report(ok, `Created branch "${name}" from ${reference}`, "Failed to create branch from stash");
    },
  });
}

export async function applyStash(reference: string) {
  if (await useRepoStore.getState().applyStash(reference)) useUiStore.getState().showToast(`Applied ${reference}`);
}

export async function popStash(reference: string) {
  if (await useRepoStore.getState().popStash(reference)) useUiStore.getState().showToast(`Popped ${reference}`);
}

export function confirmDropStash(reference: string) {
  useUiStore.getState().confirm({
    title: "Drop Stash",
    message: `Permanently drop ${reference}?`,
    confirm: "Drop",
    onOk: () =>
      void useRepoStore
        .getState()
        .dropStash(reference)
        .then((ok) => ok && useUiStore.getState().showToast(`Dropped ${reference}`)),
  });
}
