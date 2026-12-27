# SoloGit architecture

SoloGit is a **Flutter (desktop)** + **Rust** application connected via **`flutter_rust_bridge` (`2.13.0`)** using **CargoKit**. For a folder-by-folder tour, see [project-structure.md](project-structure.md).

## Layers

| Layer | Responsibility | Key Dependencies |
| --- | --- | --- |
| `crates/sologit-core` | Pure UI-agnostic hybrid Git engine: discovery, commit graph + lane geometry, status parsing, diffs, conflict parser & auto-resolver, blame, signatures, mutations, debounced file watcher | `gix = 0.91.0`, `notify = 9.0.1`, `notify-debouncer-full = 0.8.0`, `tokio = 1.55.0`, `thiserror`, `chrono` |
| `crates/sologit-bridge` | Thin FFI crate (`cdylib`, `staticlib`) exposing flat async & stream APIs with FRB-friendly DTOs (no `gix` types leaked to Dart) | `sologit-core`, `flutter_rust_bridge = 2.13.0`, `tokio` |
| `crates/sologit-mcp` | Reserved empty crate for future MCP support | — |
| `lib/` (repo root) | Flutter desktop shell (macOS, Windows, Linux): state controllers, virtualized commit graph & diff viewer, conflict resolver, custom title bar, preferences, dialogs | `flutter_rust_bridge: 2.13.0`, `window_manager`, `file_picker`, `url_launcher`, `package_info_plus`, `http` |

## Hybrid Git engine

- **Local reads (`gix` / gitoxide):** Pinned to `gix = "0.91.0"` with `sha1`, `basic`, `revision`, `index`, `status`, `worktree-mutation`, `parallel`, and `blob-diff`. Uses safe trust defaults (respects `safe.directory` and never auto-executes local hooks or custom `core.sshCommand`).
- **Mutations & remotes (system `git` CLI):** Executed via `tokio::process::Command` in `crates/sologit-core/src/cli.rs` so user hooks, GPG/SSH signing, credential helpers, and `includeIf` continue working natively.
- **VCS pluggability:** `crates/sologit-core/src/vcs.rs` defines a thin `VcsBackend` trait so another backend (such as `jj`) can plug in later.

## Safety guardrails

1. **Machine-readable output only:** Uses NUL-delimited formats (`git status --porcelain=v2 -z --branch`, `git diff-tree -z`, `git stash list --format=...%x00...`, `git log --format=%G?%x00%GS%x00%GK`, `git blame --line-porcelain`).
2. **Argument safety:** Explicit argument arrays (zero shell interpolation), leading-dash validation on branch/ref inputs, and `--` before user-controlled file paths and refs.
3. **No hangs:** Sets `GIT_TERMINAL_PROMPT=0` and `LC_ALL=C`, enforces command timeouts, and supports cooperative cancellation tokens.
4. **File watching safety:** Debounces events (~200 ms), ignores `.git/objects` and `.git/logs`, skips refreshes while `.git/index.lock` exists, and shuts down cleanly via explicit `stop_watch(watch_id)`.

## State management in Flutter

- **`AppState`** (`lib/app/app_state.dart`): owns persisted settings, recent repo list, sidebar/split geometry, toast notifications, title-bar menu state, and the active sealed `Modal`.
- **`RepoController`** (`lib/state/repo_controller.dart`): owns live Rust snapshot data, working tree status, stashes, commit graph pages, selected diff/commit files, signature info, conflict files, and the watcher stream subscription.
- **Rendering:** Keeps Impeller enabled on desktop. Commit graph lane geometry is precomputed in Rust and rendered via `ListView.builder` + `CustomPainter`; diffs are virtualized with `ListView.builder`.

## Data on disk

| What | Where |
| --- | --- |
| Settings | `~/.sologit/settings.json` |
| Recent repos & layout state | `~/.sologit/state.json` |
| App flags (e.g. dismissed update version) | `~/.sologit/prefs.json` |
| Window geometry | `~/.sologit/window.json` |
| Rotating log | `~/.sologit/sologit.log` |
