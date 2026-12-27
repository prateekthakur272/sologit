# SoloGit

**SoloGit** — an independent, local-first, distraction-free desktop Git client built with **Flutter (desktop)** and **Rust** via **`flutter_rust_bridge`**.

> **Trademark Notice:** SoloGit is an independent open-source project and is not affiliated with, endorsed by, or sponsored by the Git project or Software Freedom Conservancy. "Git" is a trademark of Software Freedom Conservancy.

![SoloGit workspace — Changes tree view, unified diff, and profile-grouped sidebar](docs/screenshots/changes-unified.png)

## Architecture

- `crates/sologit-core`: Pure UI-agnostic hybrid Git engine (`gix >= 0.91.0` for local reads, system `git` CLI via `tokio::process::Command` for mutations, `notify 9.0.1` + `notify-debouncer-full 0.8.0` for debounced file watching).
- `crates/sologit-bridge`: Thin `flutter_rust_bridge` (`2.13.0`) wrapper (`staticlib`, `cdylib`) exposing flat async/stream functions.
- `crates/sologit-mcp`: Reserved empty crate for future work.
- `lib/`, `pubspec.yaml`, `macos/`, `linux/`, `windows/`: Flutter desktop app using Impeller and CargoKit.

## Development Workflow

### Prerequisites
- Flutter `3.50.0`+ (Dart `3.14.0`+)
- Rust `1.100.1` (pinned in `rust-toolchain.toml`)
- System `git` CLI
- `flutter_rust_bridge_codegen` `2.13.0`

### Run Rust checks
```bash
cargo test
cargo clippy --all-targets
```

### Regenerate Dart / Rust bridge bindings
```bash
flutter_rust_bridge_codegen generate
```

### Run / Build the Flutter desktop app
```bash
flutter pub get
flutter analyze
flutter test
flutter build macos   # or windows / linux
```

## Documentation

See the full documentation index in [docs/README.md](docs/README.md):
- [Getting started](docs/getting-started.md) · [Features](docs/features.md) · [User manual](docs/user-manual.md)
- [Conflict resolution](docs/conflict-resolution.md) · [Keyboard shortcuts](docs/keyboard-shortcuts.md) · [Troubleshooting](docs/troubleshooting.md)
- [Architecture](docs/ARCHITECTURE.md) · [Project structure](docs/project-structure.md) · [Building and releasing](docs/building-and-releasing.md) · [Contributing](docs/contributing.md)

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
