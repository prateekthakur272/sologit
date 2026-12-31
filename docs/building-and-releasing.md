# Building and releasing

## Prerequisites

- **Node.js** `22.22.2`+ (or `24.15`+) with npm
- **Rust** `1.100.1` (pinned in `rust-toolchain.toml` with `rustfmt` and `clippy`)
- **System `git`** CLI
- Platform build tools:
  - **macOS:** Xcode Command Line Tools
  - **Windows:** MSVC Build Tools + WebView2 runtime
  - **Linux:** `build-essential`, `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `librsvg2-dev` (see [Tauri prerequisites](https://tauri.app/start/prerequisites/))

## Run in development

```bash
npm install
npm run tauri dev
```

Set `SOLOGIT_HOME` to use a data folder other than `~/.sologit`.

## Run tests and static analysis

```bash
# Rust workspace
cargo test
cargo clippy --all-targets

# Frontend
npm run check      # typecheck, lint, formatting and tests
```

## Build desktop binaries

```bash
npm run tauri build              # release app + installers for the current OS
npm run tauri build -- --debug
```

Bundles are written to `target/release/bundle/` (on macOS, `macos/SoloGit.app` and a `.dmg`).

## Publish a release

Push a tag matching the app version (`v1.0.0`), or run **Actions → Release** by hand to build without publishing. The release holds:

| Platform | Files |
| --- | --- |
| macOS (universal: Apple Silicon and Intel) | `.dmg`, `.pkg` |
| Windows x64 | `-setup.exe`, `.msix` |
| Linux x64 | `.AppImage`, `.deb`, `.rpm` |
| All | `SHA256SUMS.txt` |

Files are named `sologit-<version>+<buildNumber>-<platform>`; `buildNumber` is in `package.json`. The builds carry no publisher certificate (macOS is ad-hoc signed), so systems warn on first launch, and Windows will not install the unsigned `.msix` by double-click.

## Versioning & identity

- **App version:** `version` in `src-tauri/tauri.conf.json`; keep `package.json` and the Cargo workspace version in step. `AppMetadata` reads it at runtime from Tauri.
- **Bundle ID:** `io.github.prateekthakur272.sologit`.
- **Update checker:** `UpdateChecker` checks GitHub Releases (`releases/latest` redirect first to avoid REST API rate limits, falling back to the GitHub API).
