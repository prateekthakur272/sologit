# Features

Every panel in SoloGit reads real local repositories through Rust (`sologit-core`, behind Tauri commands)—no mocked data or cloud dashboards.

## Repositories & Navigation
- **Recent repositories:** Persisted locally in `~/.sologit/state.json` and shown as hoverable cards on the Welcome screen and in the repository switcher for fast one-click switching.
- **Live Repo Status Badges:** The repository switcher displays each repo's current branch chip, ahead/behind counts (`↑N` / `↓M`), dirty file count (or `Clean`), and a `Missing` warning if a saved folder was moved or deleted.
- **Open, Init & Clone:** Open existing repos, initialize new repos (`git init`), or use the unified **Clone Repository** dialog (**GitHub** tab with all accessible repos across connected accounts, or **URL** tab for any HTTPS/SSH URL).
- **Worktrees:** Lists the main worktree and linked worktrees with one-click switching, plus **Add Worktree** and **Remove Worktree** actions.
- **Branches & Tags:** A searchable branch pane listing local and remote branches; tags are created, pushed and deleted from the menus and command palette.

![Command palette listing repositories, branches, and Git commands](screenshots/command-palette.png)

## Working Tree & Diff Viewer
- **List & Tree Modes:** Toggle between flat relative paths and compacted collapsible directories (`src/features/changes`). Preference is persisted in `~/.sologit/settings.json`.
- **Expand / Collapse All:** Quickly expand or collapse nested directory trees.
- **Stage / Unstage / Discard:** Whole-file toggles, folder-level stage/unstage in Tree mode, **Stage All**, **Unstage All**, per-file **Discard**, and **Discard All**.
- **Context Menu:** Right-click any file to stage/unstage, discard, copy relative path, or reveal in Finder / Explorer / file manager.
- **Unified & Side-by-Side Diff:** Monospace diff viewer using `content-visibility` for off-screen lines, breadcrumb path header, pill `+N` / `−N` stats, line numbers, selectable text (`.selectable`), and binary/oversized diff placeholders (>1 MB or >5,000 lines).
- **Non-UTF-8 Path Indicator:** Flags entries whose raw Git path bytes are not valid UTF-8.

![Working Tree in Tree mode with Unified Diff and Commit panel](screenshots/changes-unified.png)

## Commit History & Graph
- **Virtualized Commit Graph:** Color-coded parallel lanes, merge curves (including octopus merges and multiple roots), short SHA, author, relative time, and ref badges computed in Rust.
- **Pagination:** Load older commits smoothly with **Load more commits**.
- **Commit Files & Actions:** Selecting a commit lists changed files with per-file diffs, **Cherry-pick**, **Revert**, and **GPG / SSH signature badge** (`Good`, `Bad`, `Untrusted`, `Unsigned`).
- **Commit, Amend & Undo:** Pinned composer with subject, optional body, **Amend HEAD** toggle, **Undo** (`git reset --soft HEAD~1`, root-commit safe), and inline error banners.

![Commit Graph with parallel lanes, ref badges, and Side-by-Side Diff](screenshots/commit-graph.png)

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

## Profiles & Identities
- **Local-Only Identities:** Manage multiple Git profiles (Personal, Work, OSS) stored in `~/.sologit/profiles.json`. Applying a profile writes strictly to each repo's local `.git/config` and never modifies global `~/.gitconfig`.
- **SSH Keys & Commit Signing:** Configure optional SSH keys (with `~` expansion, safe POSIX quoting, `-o IdentitiesOnly=yes`, native file picker, and live key-file existence checks) plus optional commit signing (`OpenPGP/GPG` or `SSH`). Switching to a profile without keys unsets local overrides cleanly.
- **Full Management & Drift Detection:** Create, edit, set a default profile, view repo usage counts, and delete with inline confirmation inside **Preferences → Profiles**. Active repo banners show `LOCAL`/`GLOBAL` scope, `Matched`/`Drifted` status, **Re-apply**, **Import as Profile**, and **Use Global**.
- **Status Bar Switcher:** Shows active SSH/signing indicators, drift warnings, checkmarks on the matched profile, **Re-apply**, and **Use global Git config**.

## GitHub Integration (Optional)
- **Keychain-Backed Auth:** Connect one or more GitHub accounts in **Preferences → GitHub** via Personal Access Token or **`gh` CLI import**. Tokens live exclusively in your OS keychain (`keyring`), never in `~/.sologit/github.json`, and can be linked to specific Git profiles.
- **Pull Requests:** Conditional **PRs** tab (shown only when a GitHub remote and account are active) with `Open` / `Closed` / `All` filters, detail view, one-click `Checkout pr-<n>`, **Open on GitHub**, and **Create Pull Request** dialog.
- **Workflows & CI Status:** Conditional **Workflows** panel showing GitHub Actions runs (`All` / `Branch` filter) and per-job step/failure summaries with **View Logs** links, plus a live TopBar badge displaying the most recent workflow run state.
- **Unified Clone Picker & Shortcuts:** Browse and clone all accessible repositories across connected accounts (paginated up to 1,000 repos, HTTPS/SSH toggle) or jump directly to repos, branches, and commits on GitHub.

## Desktop Foundation
- **Custom Title Bar & Menus:** Accent-filled title bar with native macOS traffic-light inset and native macOS menu bar (`@tauri-apps/api/menu`); inline menus and caption buttons on Windows/Linux.
- **Material 3 Desktop Theme & Scaling:** Role-based Material 3 tokens (`--primary`, `--primary-container`, `--surface*`, `--outline*`) built on SoloGit's emerald accent (`#6ee7b7` dark / `#059669` light), Light/Dark/System modes, floating worktree pill tray, tinted segmented view switcher, rounded cards/dialogs, and a connected UI zoom stepper (`⌘/Ctrl + / − / 0`).
- **Two-Pane Preferences & Feedback:** Edge-to-edge Preferences dialog with live search, icon sidebar, and dedicated **Profiles** and **GitHub** panels. Floating high-contrast Material 3 toast notifications stack up to 3 items, deduplicate consecutive messages, pause auto-dismiss on hover/focus, and use explicit semantic tones. Shared Material 3 progress bars (`LinearProgress`, `CircularProgress`) and shimmer `Skeleton` rows drive loading states.
- **Settings & Persistence:** All data lives in `~/.sologit/`.
- **Developer & Update Checker:** Built-in About, Developer/GitHub info dialog, bug-report link builder, and GitHub Releases update checker.


![Preferences dialog](screenshots/preferences.png)

![SoloGit in the light theme](screenshots/light-theme.png)
