# Building and releasing

## Prerequisites

- **Flutter SDK** `3.50.0`+ (Dart `3.14.0`+)
- **Rust** `1.100.1` (pinned in `rust-toolchain.toml` with `rustfmt` and `clippy`)
- **System `git`** CLI
- **`flutter_rust_bridge_codegen`** `2.13.0` (`cargo install flutter_rust_bridge_codegen --version 2.13.0`)
- Platform build tools:
  - **macOS:** Xcode + CocoaPods
  - **Windows:** MSVC Build Tools + CMake
  - **Linux:** CMake, Ninja, Clang, GTK 3 dev headers

## Regenerate FRB bindings

Run whenever `crates/sologit-bridge/src/api/` changes:

```bash
flutter_rust_bridge_codegen generate
```

## Run tests and static analysis

```bash
# Rust workspace
cargo test
cargo clippy --all-targets

# Flutter app
flutter pub get
flutter analyze
flutter test
```

## Build desktop binaries

```bash
flutter build macos --debug     # or --release
flutter build windows --release
flutter build linux --release
```

On macOS, the debug app bundle is produced at:

```text
build/macos/Build/Products/Debug/SoloGit.app
```

## Versioning & identity

- **App version:** set once in `pubspec.yaml` (`version:`). `AppMetadata` reads it at runtime via `package_info_plus`.
- **Bundle ID:** `io.github.prateekthakur272.sologit`.
- **Update checker:** `UpdateChecker` checks GitHub Releases (`releases/latest` redirect first to avoid REST API rate limits, falling back to the GitHub API).
