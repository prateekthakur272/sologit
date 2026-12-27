# Project structure

```text
sologit/
├── Cargo.toml                       # Rust workspace root (crates/*)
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
│   │   │   │   ├── graph.rs         # commit walk + lane/edge layout
│   │   │   │   ├── status.rs        # porcelain=v2 -z parser + ahead/behind
│   │   │   │   ├── diff.rs          # unified diff + commit files/diffs
│   │   │   │   ├── conflicts.rs     # marker parser + auto-resolver
│   │   │   │   ├── blame.rs         # line-porcelain blame parser
│   │   │   │   └── signatures.rs    # GPG/SSH %G? signature reader
│   │   │   └── write/
│   │   │       ├── index.rs         # stage/unstage/discard/commit/amend/undo/cherry-pick/revert
│   │   │       ├── branch.rs        # branch CRUD, merge, worktree add/remove
│   │   │       ├── stash.rs         # stash push/list/apply/pop/drop/diff
│   │   │       ├── remote.rs        # fetch, pull, push, init, clone
│   │   │       ├── rebase.rs        # rebase start/continue/abort/skip, abort merge
│   │   │       └── hunk.rs          # git apply --unidiff-zero hunk patching
│   │   └── tests/core_tests.rs      # Real tempfile Git repo integration tests
│   ├── sologit-bridge/              # Thin FRB wrapper crate (cdylib, staticlib)
│   │   └── src/
│   │       ├── lib.rs
│   │       └── api/git.rs           # Flat async/Stream FRB API
│   └── sologit-mcp/                 # Reserved empty crate
├── pubspec.yaml
├── flutter_rust_bridge.yaml
├── rust_builder/                    # Generated CargoKit integration
├── macos/  linux/  windows/         # Platform runners
├── lib/
│   ├── main.dart                    # Window init, RustLib.init, macOS menus
│   ├── src/rust/                    # Generated FRB Dart bindings (do not edit)
│   ├── app/                         # AppState, AppScope, Modal hierarchy
│   ├── core/                        # AppSettings, RepoRef, AppStore, Log
│   ├── state/                       # RepoController
│   ├── theme/                       # DarkPal/LightPal (Obsidian Slate + Graphite Mint), Ic/Ico
│   ├── components/                  # Reusable controls (Btn, Field, Tabs, ModalBox, SplitPane, etc.)
│   ├── ui/                          # sidebar, working_tree, commit_graph, diff_viewer, commit_panel, conflict_resolver
│   ├── features/                    # shell, preferences, developer
│   ├── platform/                    # Native dialogs, reveal, URL launcher, clipboard
│   └── utils/                       # AppConfig, AppMetadata, Paths, UpdateChecker, IssueReport
└── test/widget_test.dart            # Persistence & widget tests
```
