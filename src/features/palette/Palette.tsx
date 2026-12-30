import { useEffect, useRef, useState } from "react";
import { AppMenus, checkForUpdates } from "@/features/menu/menus";
import { Field } from "@/shared/components/field";
import { Clickable } from "@/shared/components/modifiers";
import { SectionLabel, T } from "@/shared/components/text";
import { AppMetadata } from "@/shared/lib/config";
import { THEME_MODES } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

interface Cmd {
  title: string;
  sub: string;
  badge: string;
  badgeColor: string;
  group: string;
  run: () => void;
}

export function fuzzy(q: string, t: string): number {
  if (!q) return 0;
  const ql = q.toLowerCase();
  const tl = t.toLowerCase();
  let qi = 0;
  let score = 0;
  let last = -2;
  for (let i = 0; i < tl.length; i++) {
    if (qi < ql.length && tl[i] === ql[qi]) {
      score += i === last + 1 ? 6 : 1;
      if (i === 0 || " /-_.:".includes(tl[i - 1])) score += 4;
      last = i;
      qi++;
    }
  }
  return qi === ql.length ? score - Math.trunc(t.length / 25) : -1;
}

/** Command palette for jumping to repositories, branches, profiles, and Git actions. */
export function Palette({ state, repo }: { state: AppState; repo: RepoController | null }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const selected = useRef<HTMLDivElement>(null);
  useEffect(() => input.current?.focus(), []);

  const close = () => (state.modal = null);
  const go = (f: () => void) => () => {
    close();
    f();
  };
  const hasRepo = !!repo && repo.activePath !== null;
  const snap = repo?.snapshot;
  const all: Cmd[] = [];
  const act = (title: string, f: () => void, o: { sub?: string; group?: string; badge?: string; badgeColor?: string } = {}) =>
    all.push({ title, sub: o.sub ?? "", group: o.group ?? "Commands", badge: o.badge ?? "›", badgeColor: o.badgeColor ?? "var(--muted)", run: go(f) });

  for (const r of state.repositories) {
    const prof = state.profileForRepo(r.path);
    all.push({ title: r.name, sub: prof ? `${prof.label} · ${r.path}` : r.path, badge: "REPO", badgeColor: "var(--accent)", group: "Repositories", run: go(() => state.selectRepository(r.path)) });
  }
  if (hasRepo && snap) {
    for (const b of snap.branches.filter((b) => !b.isRemote)) {
      all.push({
        title: b.name,
        sub: b.isCurrent ? "current branch" : "switch branch",
        badge: b.isCurrent ? "HEAD" : "BR",
        badgeColor: b.isCurrent ? "var(--accent)" : "var(--ok)",
        group: "Branches",
        run: go(() => !b.isCurrent && void repo.switchBranch(b.name)),
      });
    }
  }

  if (hasRepo) {
    const git = (title: string, f: () => void, o: { sub?: string; group?: string; badge?: string; badgeColor?: string } = {}) =>
      act(title, f, { group: "Git", badge: "GIT", ...o });
    const fix = (title: string, f: () => void, badgeColor: string) => git(title, f, { badge: "FIX", badgeColor });
    const maint = (title: string, f: () => void, badgeColor?: string) => act(title, f, { group: "Maintenance", badge: "MAINT", badgeColor });
    git("Refresh Repository", () => void repo.refresh(), { sub: "⌘R", badgeColor: "var(--accent)" });
    git("Fetch All Remotes", () => void repo.fetch(), { sub: "⇧⌘F" });
    git("Pull (Fast-Forward)", () => void repo.pull(), { sub: "⇧⌘L" });
    git("Push", () => void AppMenus.pushWithPublishPrompt(state, repo), { sub: "⇧⌘P" });
    git("Stage All Changes", () => void repo.stageAll());
    git("Unstage All Changes", () => void repo.unstageAll());
    git("Discard All Changes…", () => AppMenus.discardAll(state, repo), { badgeColor: "var(--err)" });
    git("Undo Last Commit", () => void AppMenus.undoLastCommit(state, repo), { sub: "reset --soft HEAD~1" });
    git("New Branch…", () => AppMenus.newBranch(state, repo), { sub: "⇧⌘N" });
    git("Stash Changes…", () => AppMenus.stashChanges(state, repo));
    if (repo.stashes.length) git("Pop Latest Stash", () => void repo.popStash(repo.stashes[0].reference), { sub: repo.stashes[0].message });
    if (repo.conflictedFiles.length) {
      fix("Auto-Resolve Conflicts (Smart)", () => void repo.autoResolveAll("smart"), "var(--warn)");
      fix("Abort Merge", () => void repo.abortMerge(), "var(--err)");
      fix("Continue Rebase", () => void repo.continueRebase(), "var(--warn)");
      fix("Skip Rebase Commit", () => void repo.skipRebase(), "var(--warn)");
      fix("Abort Rebase", () => void repo.abortRebase(), "var(--err)");
      fix("Abort Cherry-pick", () => void repo.abortCherryPick(), "var(--err)");
      fix("Abort Revert", () => void repo.abortRevert(), "var(--err)");
    }
    git("Rename Current Branch…", () => AppMenus.renameBranch(state, repo));
    git("Rebase Current Branch…", () => AppMenus.startRebase(state, repo));
    git("Create Tag…", () => AppMenus.createTag(state, repo), { badge: "TAG" });
    git("Delete Tag…", () => AppMenus.deleteTag(state, repo), { badge: "TAG" });
    git("Push Tag…", () => AppMenus.pushTag(state, repo), { badge: "TAG" });
    git("Force Push (with lease)…", () => AppMenus.forcePushWithLease(state, repo), { badge: "PUSH", badgeColor: "var(--warn)" });
    maint("Purge Path from History…", () => AppMenus.purgePathFromHistory(state, repo), "var(--err)");
    maint("Find Large Files in History…", () => (state.modal = { kind: "largeFiles" }));
    maint("Optimize Repository (GC)", () => void AppMenus.optimizeRepository(state, repo));
    maint("Clean Untracked Files…", () => void AppMenus.cleanUntrackedWithPreview(state, repo), "var(--warn)");
    maint("Prune Stale Remote Branches", () => void AppMenus.pruneRemoteBranches(state, repo));
    git("Add Worktree…", () => AppMenus.addWorktree(state, repo));
    git(Platform.isMac ? "Reveal Repository in Finder" : "Show Repository in File Manager", () => void Platform.reveal(repo.activePath!));

    for (const prof of state.profiles) {
      act(
        `Use Profile: ${prof.label}`,
        async () => {
          if (await repo.applyIdentity({ name: prof.name, email: prof.email, sshKeyPath: prof.sshKeyPath })) {
            state.assignProfileToRepo(repo.activePath!, prof.id);
            state.showToast(`Switched to ${prof.label}`);
          } else if (repo.error !== null) state.showToast(repo.error);
        },
        { sub: `${prof.name} <${prof.email}>`, group: "Profiles", badge: "ID", badgeColor: "var(--accent)" },
      );
    }

    const view = (title: string, tab: string, sub: string) => act(title, () => repo.setCenterTab(tab), { sub, group: "View" });
    view("View: Changes", "Changes", "⌘1");
    view("View: History (Commits)", "History", "⌘2");
    view("View: Stashes", "Stashes", "⌘3");
    view("View: Conflicts", "Conflicts", "⌘4");
    view("View: History (Time Travel / Reflog)", "Reflog", "⌘5");
  }
  const v = (title: string, f: () => void, sub = "") => act(title, f, { sub, group: "View" });
  const s = state.settings;
  v("Toggle Sidebar", () => (state.sidebarVisible = !state.sidebarVisible), "⌘B");
  v("Toggle Tree / List View in Changes", () => state.updateSettings({ changesTreeMode: !s.changesTreeMode }));
  v("Toggle Diff Layout", () => state.toggleDiffLayout());
  v("Toggle Line Numbers in Diff", () => state.updateSettings({ showLineNumbers: !s.showLineNumbers }));
  for (const m of THEME_MODES.filter((m) => m.id !== s.theme)) v(`Theme: ${m.label}`, () => state.updateSettings({ theme: m.id }));
  v("Zoom In", () => state.zoom(1), "⌘+");
  v("Zoom Out", () => state.zoom(-1), "⌘−");
  v("Reset Zoom", () => state.zoom(0), "⌘0");

  act("Open Repository…", () => void AppMenus.openRepo(state), { sub: "⌘O" });
  if (repo) {
    act("Init Repository…", () => void AppMenus.initRepo(state, repo));
    act("Clone Repository…", () => AppMenus.cloneRepo(state, repo));
  }
  act("Preferences…", () => (state.modal = { kind: "settings" }), { sub: "⌘," });
  act("Welcome Guide…", () => (state.modal = { kind: "onboarding" }));
  act("Developer Info…", () => (state.modal = { kind: "developer" }));
  act("Show Data Folder", () => void Platform.reveal(AppMetadata.host.dataDir));
  act("About SoloGit", () => (state.modal = { kind: "about" }));
  act("Check for Updates…", () => void checkForUpdates(state));

  const results = q.trim()
    ? all
        .map((c) => [c, fuzzy(q.trim(), `${c.title} ${c.sub}`)] as const)
        .filter(([, score]) => score >= 0)
        .sort((a, b) => b[1] - a[1])
        .map(([c]) => c)
    : all.slice(0, 40);
  const index = results.length ? Math.min(results.length - 1, Math.max(0, sel)) : 0;

  useEffect(() => selected.current?.scrollIntoView({ block: "nearest" }), [index]);

  const rule = <div className="shrink0" style={{ height: 1, background: "var(--border)" }} />;
  return (
    <div
      className="col"
      style={{ position: "absolute", inset: 0, alignItems: "center", paddingTop: 80, background: "rgb(0 0 0 / 0.45)", zIndex: 20 }}
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        role="dialog"
        aria-label="Command palette"
        className="col"
        style={{ width: 640, maxWidth: "100%", position: "relative", overflow: "hidden", borderRadius: 12, background: "var(--panel)" }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setSel(Math.min(index + 1, Math.max(0, results.length - 1)));
          else if (e.key === "ArrowUp") setSel(Math.max(0, index - 1));
          else if (e.key === "Enter") results[index]?.run();
          else if (e.key === "Escape") close();
          else return;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div className="row" style={{ padding: 12, gap: 10 }}>
          <T text="⌘K" color="var(--accent)" mono weight={700} softWrap={false} />
          <div className="grow">
            <Field
              value={q}
              onChange={(value) => {
                setQ(value);
                setSel(0);
              }}
              placeholder="Search repositories or commands…"
              bordered={false}
              inputRef={input}
            />
          </div>
        </div>
        {rule}
        {!results.length ? (
          <div style={{ padding: 16 }}>
            <T text="No matches" color="var(--muted)" />
          </div>
        ) : (
          <div style={{ maxHeight: 380, overflowY: "auto" }}>
            {results.map((c, i) => (
              <div key={`${c.group}/${c.title}/${c.sub}`} ref={i === index ? selected : undefined}>
                {c.group !== results[i - 1]?.group && (
                  <div style={{ padding: "8px 14px 2px" }}>
                    <SectionLabel text={c.group.toUpperCase()} />
                  </div>
                )}
                <Clickable onClick={c.run}>
                  <div className="row" style={{ gap: 10, padding: "7px 14px", background: i === index ? "var(--selected)" : "transparent" }}>
                    <div className="shrink0" style={{ width: 44 }}>
                      <T text={c.badge} color={c.badgeColor} size={11} weight={700} softWrap={false} />
                    </div>
                    {/* Two flexible children: each may take at most half of the free width. */}
                    <div style={{ minWidth: 0, maxWidth: c.sub ? "calc((100% - 64px) / 2)" : undefined }}>
                      <T text={c.title} maxLines={1} ellipsis />
                    </div>
                    {c.sub && (
                      <div style={{ minWidth: 0, maxWidth: "calc((100% - 64px) / 2)" }}>
                        <T text={c.sub} color="var(--muted)" size={12} maxLines={1} ellipsis />
                      </div>
                    )}
                  </div>
                </Clickable>
              </div>
            ))}
          </div>
        )}
        {rule}
        <div className="row" style={{ gap: 16, padding: "6px 14px" }}>
          <T text="↑↓ navigate" color="var(--muted)" size={11} />
          <T text="↵ run" color="var(--muted)" size={11} />
          <T text="esc close" color="var(--muted)" size={11} />
          <div className="grow" />
          <T text={`${results.length} results`} color="var(--muted)" size={11} softWrap={false} />
        </div>
        <div style={{ position: "absolute", inset: 0, borderRadius: 12, boxShadow: "inset 0 0 0 1px var(--border)", pointerEvents: "none" }} />
      </div>
    </div>
  );
}
