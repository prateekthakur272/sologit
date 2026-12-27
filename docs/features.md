# Features

Every panel in SoloGit reads real local repositories through Rust (`sologit-core` + `flutter_rust_bridge`)—no mocked data or cloud dashboards.

## Repositories & Navigation
- **Recent repositories:** Persisted locally in `~/.sologit/state.json` for fast one-click switching.
- **Open, Init & Clone:** Open existing repos, initialize new repos (`git init`), or clone from HTTPS/SSH URLs.
- **Worktrees:** Lists the main worktree and linked worktrees with one-click switching, plus **Add Worktree** and **Remove Worktree** actions.
- **Branches, Tags & Refs:** Collapsible sidebar sections showing local/remote branches, tags, and raw refs.

## Working Tree & Diff Viewer
- **List & Tree Modes:** Toggle between flat relative paths and compacted collapsible directories (`lib/ui`). Preference is persisted in `~/.sologit/settings.json`.
- **Expand / Collapse All:** Quickly expand or collapse nested directory trees.
- **Stage / Unstage / Discard:** Whole-file toggles, folder-level stage/unstage in Tree mode, **Stage All**, **Unstage All**, per-file **Discard**, and **Discard All**.
- **Context Menu:** Right-click any file to stage/unstage, discard, copy relative path, or reveal in Finder / Explorer / file manager.
- **Unified & Side-by-Side Diff:** Virtualized `ListView.builder` monospace diff viewer with line numbers, selectable text (`SelectionArea`), and binary/oversized diff placeholders (>1 MB or >5,000 lines).
- **Non-UTF-8 Path Indicator:** Flags entries whose raw Git path bytes are not valid UTF-8.

![Working Tree in Tree mode with Unified Diff and Commit panel](screenshots/changes-unified.png)

## Commit History & Graph
- **Virtualized Commit Graph:** Color-coded parallel lanes, merge curves (including octopus merges and multiple roots), short SHA, author, relative time, and ref badges computed in Rust.
- **Pagination:** Load older commits smoothly with **Load more commits**.
- **Commit Files & Actions:** Selecting a commit lists changed files with per-file diffs, **Cherry-pick**, **Revert**, and **GPG / SSH signature badge** (`Good`, `Bad`, `Untrusted`, `Unsigned`).
- **Commit, Amend & Undo:** Pinned composer with subject, optional body, **Amend HEAD** toggle, **Undo** (`git reset --soft HEAD~1`, root-commit safe), and inline error banners.

![Commit Graph with parallel lanes, signature badge, and Side-by-Side Diff](screenshots/commit-graph.png)

## Branches, Stash & Remotes
- **Branch Management:** Create & switch (`-b` guarded against leading dashes), switch local branches by click, merge into current branch (`--no-edit`), and delete local branches with confirmation.
- **Stash Stack:** Push stashes (including untracked files), preview stash diffs by clicking any row, **Apply**, **Pop**, and **Drop**.
- **Fetch, Pull & Push:** Top-bar actions with live status, `--ff-only` pulls, `--all --prune` fetches, ahead/behind divergence (`↑N ↓M`), and automatic **Publish Branch** prompt when pushing a branch with no upstream.

## Conflict Resolution & Rebase
- **Conflicts Tab:** Live badge count showing unmerged files.
- **3-Way Conflict Cards:** Side-by-side **Ours** / **Base** (diff3) / **Theirs** blocks with per-block **Accept Ours**, **Accept Theirs**, and **Keep Both** actions.
- **Auto-Resolve All:** Batch resolve using `Smart` (resolves identical sides, empty-side additions/deletions, and base-unchanged sides while preserving ambiguous conflicts), `All Ours`, `All Theirs`, or `Keep Both`.
- **Merge & Rebase Recovery:** **Abort Merge**, **Continue Rebase** (`-c core.editor=true`), and **Abort Rebase** controls.

![3-Way Conflict Resolver with Auto-Resolve controls](screenshots/conflicts.png)

## Desktop Foundation
- **Custom Title Bar & Menus:** Native macOS traffic-light inset and `PlatformMenuBar`; inline menus and caption buttons on Windows/Linux.
- **Theme & Scaling:** Dark-first **Obsidian Slate** theme with **Graphite Mint** accent (`#6EE7B7` dark / `#059669` light), Light/Dark/System modes, and UI zoom (`⌘/Ctrl + / − / 0`).
- **Settings & Persistence:** All data lives in `~/.sologit/`.
- **Developer & Update Checker:** Built-in About, Developer/GitHub info dialog, bug-report link builder, and GitHub Releases update checker.

![Reflog and Time Travel view](screenshots/reflog.png)

![Preferences dialog](screenshots/preferences.png)
