# Project structure

```text
sologit/
├── Cargo.toml                       # Rust workspace root (crates/*, src-tauri)
├── rust-toolchain.toml              # Pinned Rust toolchain (1.100.1)
├── LICENSE                          # Apache-2.0
├── README.md                        # Overview, setup, trademark notice
├── docs/                            # User & developer documentation
├── crates/
│   ├── sologit-core/                # UI-agnostic hybrid Git engine
│   │   ├── src/
│   │   │   ├── lib.rs
│   │   │   ├── error.rs             # Structured AppError enum
│   │   │   ├── model.rs             # Shared DTOs
│   │   │   ├── vcs.rs               # VcsBackend trait
│   │   │   ├── cli.rs               # Safe tokio::process::Command runner
│   │   │   ├── watch.rs             # Debounced notify v9 watcher
│   │   │   ├── read/
│   │   │   │   ├── repo.rs          # gix discovery & RepoSnapshot
│   │   │   │   ├── refs.rs          # branches, tags, worktrees, refs
│   │   │   │   ├── remote_info.rs   # GitHub remote URL parser & detector
│   │   │   │   ├── graph.rs         # commit walk + lane/edge layout
│   │   │   │   ├── status.rs        # porcelain=v2 -z parser + ahead/behind
│   │   │   │   ├── diff.rs          # unified diff + commit files/diffs
│   │   │   │   ├── conflicts.rs     # marker parser + auto-resolver
│   │   │   │   ├── blame.rs         # line-porcelain blame parser
│   │   │   │   ├── reflog.rs        # reflog / time-travel entries
│   │   │   │   └── signatures.rs    # GPG/SSH %G? signature reader
│   │   │   └── write/
│   │   │       ├── index.rs         # stage/unstage/discard/commit/amend/undo/cherry-pick/revert
│   │   │       ├── branch.rs        # branch CRUD, merge, worktree add/remove
│   │   │       ├── stash.rs         # stash push/list/apply/pop/drop/diff
│   │   │       ├── remote.rs        # fetch, pull, push, init, clone
│   │   │       ├── rebase.rs        # rebase start/continue/abort/skip, abort merge
│   │   │       ├── hunk.rs          # git apply --unidiff-zero hunk patching
│   │   │       ├── tag.rs           # tag create/delete/push
│   │   │       ├── identity.rs      # local .git/config user, SSH key & signing writer
│   │   │       └── maintenance.rs   # purge, large files, GC, clean, prune
│   │   └── tests/core_tests.rs      # Real tempfile Git repo integration tests
│   └── sologit-mcp/                 # Reserved empty crate
├── src-tauri/                       # Tauri app (Rust)
│   ├── tauri.conf.json              # Window, CSP, bundle identity
│   ├── capabilities/default.json    # Plugin permissions
│   ├── icons/
│   └── src/
│       ├── main.rs  lib.rs          # App setup & command registration
│       ├── commands/                # One module per area
│       │   ├── repository.rs  changes.rs  history.rs  branches.rs
│       │   ├── stash.rs  remote.rs  conflicts.rs  maintenance.rs  watch.rs
│       │   ├── github.rs            # GitHub auth, repos, PRs, checks & workflows
│       │   └── dto.rs  error.rs     # Types sent to the frontend
│       ├── github/                  # OS keychain auth (keyring) & GitHub REST client
│       ├── system.rs                # Data files, log, reveal, update check
│       └── window.rs                # Window geometry
├── index.html  package.json  vite.config.ts  tsconfig.json  eslint.config.js  .prettierrc.json
├── src/                             # Frontend; imported as "@/..."
│   ├── main.tsx                     # Entry point
│   ├── app/                         # Global styles, shell layout, panes, modals, error boundary
│   │   └── hooks/                   # Window, theme, shortcuts, menu and startup wiring
│   ├── features/                    # One folder per area; each component has its own .module.css
│   │   ├── actions/                 # Git operations with their prompts, confirmations and toasts
│   │   ├── titlebar/  menu/  toolbar/  statusbar/  toast/  palette/
│   │   ├── repository/  branches/  worktrees/  changes/  diff/
│   │   ├── history/ (graph/)  stashes/  conflicts/  profiles/  github/  git-setup/
│   │   └── dialogs/  preferences/  onboarding/  developer/
│   ├── shared/
│   │   ├── components/              # Reusable controls (Btn, Field, Tabs, ModalBox, Bar, Banner, etc.)
│   │   ├── lib/                     # Settings model, storage, log, platform, updates
│   │   └── theme/                   # Colour helpers and icons
│   ├── state/                       # Zustand stores: appStore, uiStore, diffStore, repoStore, githubStore, modal
│   └── ipc/                         # Typed wrappers for Rust commands (git.ts, github.ts)
└── test/                            # Frontend unit & component tests
    ├── app.test.tsx                 # Persistence, shell, onboarding, views & stale-diff race test
    ├── helpers-and-stores.test.ts   # fileTree, diffRows, fuzzy & repoStore stale-repo tests
    ├── profiles.test.ts             # Profile validation, drift detection, storage & store tests
    ├── github.test.ts               # Account resolution, token-stripping & stale-remote tests
    └── toast.test.tsx               # Toast tone inference, stacking, dedupe & hover pause tests
```
