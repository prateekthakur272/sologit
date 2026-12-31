# SoloGit architecture

SoloGit is a **Tauri 2** application: a **React** + **TypeScript** interface in the system webview, calling a **Rust** backend over Tauri commands. For a folder-by-folder tour, see [project-structure.md](project-structure.md).

## Layers

| Layer | Responsibility | Key Dependencies |
| --- | --- | --- |
| `crates/sologit-core` | Pure UI-agnostic hybrid Git engine: discovery, commit graph + lane geometry, status parsing, diffs, conflict parser & auto-resolver, blame, signatures, mutations, debounced file watcher | `gix = 0.91.0`, `notify = 9.0.1`, `notify-debouncer-full = 0.8.0`, `tokio = 1.55.0`, `thiserror`, `chrono` |
| `src-tauri/` | Tauri shell: async commands over the core with camelCase DTOs (no `gix` types leaked to the frontend), watcher channel, data files, window geometry | `tauri 2`, dialog / opener / clipboard plugins, `reqwest` (update check) |
| `crates/sologit-mcp` | Reserved empty crate for future MCP support | — |
| `src/` | Interface: Zustand domain stores, virtualized commit graph, diff viewer, conflict resolver, custom title bar, preferences, dialogs | `react`, `zustand`, `@tauri-apps/api`, `@material-design-icons/svg` |

## Hybrid Git engine

- **Local reads (`gix` / gitoxide):** Pinned to `gix = "0.91.0"` with `sha1`, `basic`, `revision`, `index`, `status`, `worktree-mutation`, `parallel`, and `blob-diff`. Uses safe trust defaults (respects `safe.directory` and never auto-executes local hooks or custom `core.sshCommand`).
- **Mutations & remotes (system `git` CLI):** Executed via `tokio::process::Command` in `crates/sologit-core/src/cli.rs` so user hooks, GPG/SSH signing, credential helpers, and `includeIf` continue working natively.
- **VCS pluggability:** `crates/sologit-core/src/vcs.rs` defines a thin `VcsBackend` trait so another backend (such as `jj`) can plug in later.

## Safety guardrails

1. **Machine-readable output only:** Uses NUL-delimited formats (`git status --porcelain=v2 -z --branch`, `git diff-tree -z`, `git stash list --format=...%x00...`, `git log --format=%G?%x00%GS%x00%GK`, `git blame --line-porcelain`).
2. **Argument safety:** Explicit argument arrays (zero shell interpolation), leading-dash validation on branch/ref inputs, and `--` before user-controlled file paths and refs.
3. **No hangs:** Sets `GIT_TERMINAL_PROMPT=0` and `LC_ALL=C`, enforces command timeouts, and supports cooperative cancellation tokens.
4. **File watching safety:** Debounces events (~200 ms), ignores `.git/objects` and `.git/logs`, skips refreshes while `.git/index.lock` exists, and shuts down cleanly via explicit `stop_watch(watch_id)`.

## State management in the frontend

- **Zustand domain stores** (`src/state/`): focused, immutable stores with selector-based subscriptions so changes in one domain do not re-render unrelated chrome:
  - **`useAppStore`** (`src/state/appStore.ts`): persisted settings, layout fractions, repositories, and Git identity profiles.
  - **`useUiStore`** (`src/state/uiStore.ts`): ephemeral modals, stacked toast notifications (deduplication, explicit tones, hover pause/resume), update banner, and title-bar menu state.
  - **`useDiffStore`** (`src/state/diffStore.ts`): active file/commit/stash selection and diff loading, with request-generation guards against stale responses.
  - **`useRepoStore`** (`src/state/repoStore.ts`): live Rust snapshot data, working tree status, stashes, commit graph pages, conflict files, parallelized `Promise.all` refreshes, Git mutations, and the watcher channel.
  - **`useGitHubStore`** (`src/state/githubStore.ts`): connected GitHub account metadata (linked to Git profiles), active GitHub remote detection, Pull Requests, workflow runs/jobs, and request-generation stale guards.
- **Containers and views:** larger views (`WorkingTreeView`, `CommitGraphView`, `ConflictResolverView`, `DiffViewer`, `CommitPanel`, `WorktreeTabs`) take only props; a small container next to each connects it to the stores with selector hooks.
- **Actions:** anything that prompts, confirms or reports a result lives in `src/features/actions/` and reads live store state via `.getState()`, so menus, shortcuts, the palette and buttons behave the same way without threading store arguments.
- **Rendering:** commit graph lane geometry is precomputed in Rust and drawn as SVG over a virtualized list; diff rows use `content-visibility` so off-screen lines are not laid out.

## Frontend ↔ Rust

Every Git operation is a `#[tauri::command]` in a module under `src-tauri/src/commands/`, wrapped by a typed function in `src/ipc/git.ts`. The frontend has no filesystem access of its own: data files are read and written by commands in `src-tauri/src/system.rs`, and plugin permissions are limited to those in `src-tauri/capabilities/default.json`.

## Data on disk

| What | Where |
| --- | --- |
| Settings | `~/.sologit/settings.json` |
| Saved Git profiles | `~/.sologit/profiles.json` |
| GitHub account metadata (no tokens; tokens in OS keychain) | `~/.sologit/github.json` |
| Recent repos & layout state | `~/.sologit/state.json` |
| App flags (e.g. dismissed update version) | `~/.sologit/prefs.json` |
| Window geometry | `~/.sologit/window.json` |
| Rotating log | `~/.sologit/sologit.log` |
