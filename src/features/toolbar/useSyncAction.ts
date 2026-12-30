import { useRef, useState } from "react";
import { Ic, type IconData } from "@/shared/theme/icons";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";

type SyncKind = "fetch" | "pull" | "push" | "sync";

/** What the sync button offers right now (fetch, pull, push or both), and whether it is running. */
export function useSyncAction() {
  const ahead = useRepoStore((s) => s.snapshot?.ahead ?? 0);
  const behind = useRepoStore((s) => s.snapshot?.behind ?? 0);
  const loading = useRepoStore((s) => s.loading);
  const mutating = useRepoStore((s) => s.mutating);
  const [active, setActive] = useState<SyncKind | null>(null);
  const running = useRef(false);
  const syncing = active !== null;
  const busy = syncing || loading || mutating;

  const run = async (kind: SyncKind, fn: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    setActive(kind);
    try {
      await fn();
    } finally {
      running.current = false;
      setActive(null);
    }
  };
  const push = async () => {
    const msg = await useRepoStore.getState().push();
    const ui = useUiStore.getState();
    if (msg !== null) return ui.showToast(msg);
    const repo = useRepoStore.getState();
    if (!repo.error?.toLowerCase().includes("no upstream")) return;
    const branch = repo.snapshot?.info.headName;
    if (!branch) return;
    ui.confirm({
      title: "Publish Branch",
      message: `Branch "${branch}" has no upstream. Publish it to origin/${branch}?`,
      confirm: "Publish",
      onOk: () =>
        void run("push", async () => {
          const m = await useRepoStore.getState().push(true);
          if (m !== null) useUiStore.getState().showToast(m);
        }),
    });
  };
  const s = (n: number) => (n === 1 ? "" : "s");

  let icon: IconData, label: string, subtitle: string, tooltip: string, highlight: boolean, kind: SyncKind, action: () => Promise<void>;
  if (behind > 0 && ahead > 0) {
    [icon, highlight, kind] = [Ic.fetch, true, "sync"];
    label = active === "sync" ? "Syncing…" : "Pull & Push";
    subtitle = active === "sync" ? "Updating with origin…" : `${behind} behind · ${ahead} ahead`;
    tooltip = `Pull ${behind} commit(s) then push ${ahead} commit(s)`;
    action = async () => {
      if ((await useRepoStore.getState().pull()) !== null) await push();
    };
  } else if (behind > 0) {
    [icon, highlight, kind] = [Ic.pull, true, "pull"];
    label = active === "pull" ? "Pulling…" : "Pull origin";
    subtitle = active === "pull" ? "Receiving commits…" : `${behind} commit${s(behind)} behind`;
    tooltip = `Pull ${behind} commit(s) from remote (fast-forward only)`;
    action = async () => {
      const m = await useRepoStore.getState().pull();
      if (m !== null) useUiStore.getState().showToast(m);
    };
  } else if (ahead > 0) {
    [icon, highlight, kind] = [Ic.push, true, "push"];
    label = active === "push" ? "Pushing…" : "Push origin";
    subtitle = active === "push" ? "Uploading commits…" : `${ahead} commit${s(ahead)} ahead`;
    tooltip = `Push ${ahead} commit(s) to remote`;
    action = push;
  } else {
    [icon, highlight, kind] = [Ic.fetch, false, "fetch"];
    label = active === "fetch" ? "Fetching…" : "Fetch origin";
    subtitle = active === "fetch" ? "Checking remotes…" : "Check remotes for updates";
    tooltip = "Fetch latest changes from remotes";
    action = async () => {
      const m = await useRepoStore.getState().fetch();
      if (m !== null) useUiStore.getState().showToast(m);
    };
  }
  return {
    icon,
    label,
    subtitle,
    tooltip,
    highlight,
    busy,
    active,
    start: () => void run(kind, action),
  };
}
