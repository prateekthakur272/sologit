import { useRef, useState } from "react";
import { Tooltip } from "@/shared/components/Tooltip";
import { useHover } from "@/shared/components/modifiers";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

type SyncKind = "fetch" | "pull" | "push" | "sync";

export function SyncButton({ state, repo }: { state: AppState; repo: RepoController }) {
  const [active, setActive] = useState<SyncKind | null>(null);
  const running = useRef(false);
  const [hov, bind] = useHover();
  const syncing = active !== null;
  const ahead = repo.snapshot?.ahead ?? 0;
  const behind = repo.snapshot?.behind ?? 0;
  const busy = syncing || repo.loading || repo.mutating;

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
    const msg = await repo.push();
    if (msg !== null) return state.showToast(msg);
    if (!repo.error?.toLowerCase().includes("no upstream")) return;
    const branch = repo.snapshot?.info.headName;
    if (!branch) return;
    state.modal = {
      kind: "confirm", title: "Publish Branch", message: `Branch "${branch}" has no upstream. Publish it to origin/${branch}?`, confirm: "Publish",
      onOk: () =>
        void run("push", async () => {
          const m = await repo.push(true);
          if (m !== null) state.showToast(m);
        }),
    };
  };
  const s = (n: number) => (n === 1 ? "" : "s");

  let icon: IconData, label: string, subtitle: string, tooltip: string, highlight: boolean, kind: SyncKind, action: () => Promise<void>;
  if (behind > 0 && ahead > 0) {
    [icon, highlight, kind] = [Ic.fetch, true, "sync"];
    label = active === "sync" ? "Syncing…" : "Pull & Push";
    subtitle = active === "sync" ? "Updating with origin…" : `${behind} behind · ${ahead} ahead`;
    tooltip = `Pull ${behind} commit(s) then push ${ahead} commit(s)`;
    action = async () => {
      if ((await repo.pull()) !== null) await push();
    };
  } else if (behind > 0) {
    [icon, highlight, kind] = [Ic.pull, true, "pull"];
    label = active === "pull" ? "Pulling…" : "Pull origin";
    subtitle = active === "pull" ? "Receiving commits…" : `${behind} commit${s(behind)} behind`;
    tooltip = `Pull ${behind} commit(s) from remote (fast-forward only)`;
    action = async () => {
      const m = await repo.pull();
      if (m !== null) state.showToast(m);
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
      const m = await repo.fetch();
      if (m !== null) state.showToast(m);
    };
  }
  const strong = syncing || highlight;
  const animation = !syncing ? undefined : `${active === "pull" ? "sync-down" : active === "push" ? "sync-up" : "spin"} 900ms linear infinite`;
  const line = { fontWeight: 600, lineHeight: 1.2, whiteSpace: "nowrap" } as const;

  return (
    <Tooltip message={tooltip}>
      <div
        {...bind}
        role="button"
        aria-disabled={busy}
        className="row"
        onClick={busy ? undefined : () => void run(kind, action)}
        style={{ height: 48, minWidth: 175, padding: "0 14px", gap: 10, cursor: busy ? "default" : "pointer", background: hov ? "var(--hover)" : "transparent", opacity: !busy || syncing ? 1 : 0.55 }}
      >
        <div style={{ animation }}>
          <Ico icon={icon} size={16} tint={strong || hov ? "var(--accent)" : alpha("var(--accent)", 0.78)} />
        </div>
        <div className="col" style={{ justifyContent: "center" }}>
          <span style={{ ...line, fontSize: ts(12.5), color: strong ? "var(--accent)" : "var(--text)" }}>{label}</span>
          <span style={{ ...line, fontSize: ts(10.5), fontWeight: 400, color: "var(--muted)" }}>{subtitle}</span>
        </div>
      </div>
    </Tooltip>
  );
}
