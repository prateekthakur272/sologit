# Contributing

Thank you for contributing to SoloGit.

## Development workflow

1. Fork and clone the repository.
2. Ensure Rust `1.100.1`, Flutter `3.50.0`+, and `flutter_rust_bridge_codegen 2.13.0` are installed.
3. Make changes in vertical slices: `sologit-core` first, then `sologit-bridge` + codegen, then the Flutter app (`lib/`).
4. Before opening a pull request, run:

```bash
cargo test
cargo clippy --all-targets
flutter analyze && flutter test
```

## Design & safety guidelines

- **Keep Git logic in Rust:** Dart handles state management, virtualized rendering, keyboard shortcuts, and dialogs.
- **Machine-readable output only:** Never parse human-formatted Git output; prefer NUL-delimited (`-z` / `%x00`) formats.
- **Argument safety:** Never interpolate user input into shell commands. Pass explicit argument arrays and `--` before user-controlled paths and refs.
- **No hangs:** Set `GIT_TERMINAL_PROMPT=0` and enforce timeouts on every subprocess.
- **No fake data:** Every panel must reflect real local repositories.
- **Do not edit generated files:** Never hand-edit `lib/src/rust/`; regenerate with `flutter_rust_bridge_codegen generate`.

## License & trademark

By submitting a contribution, you agree that it will be licensed under the [Apache License, Version 2.0](../LICENSE).

SoloGit is an independent project and is not affiliated with or endorsed by the Git project or Software Freedom Conservancy.
