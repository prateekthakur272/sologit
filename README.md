# SoloGit

**SoloGit** — an independent, local-first, distraction-free desktop Git client built with **Tauri 2**, **React** + **TypeScript** and **Rust**.

> **Trademark Notice:** SoloGit is an independent open-source project and is not affiliated with, endorsed by, or sponsored by the Git project or Software Freedom Conservancy. "Git" is a trademark of Software Freedom Conservancy.

![SoloGit workspace — Changes tree view, and unified diff](docs/screenshots/changes-unified.png)

## Architecture

- `crates/sologit-core`: Pure UI-agnostic hybrid Git engine (`gix >= 0.91.0` for local reads, system `git` CLI via `tokio::process::Command` for mutations, `notify 9.0.1` + `notify-debouncer-full 0.8.0` for debounced file watching).
- `src-tauri/`: Tauri 2 shell exposing the engine as async commands, plus app data files and window geometry.
- `src/`: React + TypeScript interface with Zustand domain stores, CSS Modules, and Material 3 desktop tokens.
- `crates/sologit-mcp`: Reserved empty crate for future work.

## Development Workflow

### Prerequisites
- Node.js `22.22.2`+ (or `24.15`+) with npm
- Rust `1.100.1` (pinned in `rust-toolchain.toml`)
- System `git` CLI
- [Tauri platform dependencies](https://tauri.app/start/prerequisites/)

### Run the app
```bash
npm install
npm run tauri dev
```

### Test and build
```bash
cargo test
cargo clippy --all-targets
npm run check      # typecheck, lint, formatting and tests
npm run tauri build
```

## Documentation

See the full documentation index in [docs/README.md](docs/README.md):
- [Getting started](docs/getting-started.md) · [Features](docs/features.md) · [User manual](docs/user-manual.md)
- [Conflict resolution](docs/conflict-resolution.md) · [Keyboard shortcuts](docs/keyboard-shortcuts.md) · [Troubleshooting](docs/troubleshooting.md)
- [Architecture](docs/ARCHITECTURE.md) · [Project structure](docs/project-structure.md) · [Building and releasing](docs/building-and-releasing.md) · [Contributing](docs/contributing.md)

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
