# Contributing

Thank you for contributing to SoloGit.

## Development workflow

1. Fork and clone the repository.
2. Ensure Rust `1.100.1` and Node.js `22.22.2`+ (or `24.15`+) are installed, then run `npm install`.
3. Make changes in vertical slices: `sologit-core` first, then the command in `src-tauri/src/commands/` (registered in `lib.rs`) and its wrapper in `src/ipc/git.ts`, then the interface in `src/features/`.
4. Before opening a pull request, run:

```bash
cargo test
cargo clippy --all-targets
npm run check          # typecheck, lint, formatting and tests; `npm run format` fixes formatting
```

## Design & safety guidelines

- **No inline styles:** style with a CSS Module beside the component, use Material 3 role tokens from `src/app/styles.css`, and pass values only known at run time with `cssVars()` (`src/shared/lib/css.ts`). Global rules live in `src/app/styles.css` and `src/shared/theme/views.css`.
- **Native interactive controls:** use `<button type="button">` for clickable actions/toggles instead of `<div role="button">` so keyboard activation and `:focus-visible` rings work natively.
- **State management:** put shared state in the Zustand domain stores (`src/state/appStore.ts`, `uiStore.ts`, `diffStore.ts`, `repoStore.ts`) and subscribe narrowly with selectors. Keep `src/shared/` free of imports from `src/state/`.
- **Keep Git logic in Rust:** TypeScript handles state management, virtualized rendering, keyboard shortcuts, and dialogs.
- **Machine-readable output only:** Never parse human-formatted Git output; prefer NUL-delimited (`-z` / `%x00`) formats.
- **Argument safety:** Never interpolate user input into shell commands. Pass explicit argument arrays and `--` before user-controlled paths and refs.
- **No hangs:** Set `GIT_TERMINAL_PROMPT=0` and enforce timeouts on every subprocess.
- **No fake data:** Every panel must reflect real local repositories.
- **Keep types in step:** A DTO changed in `src-tauri/src/commands/dto.rs` must be changed in `src/ipc/git.ts` too.

## License & trademark

By submitting a contribution, you agree that it will be licensed under the [Apache License, Version 2.0](../LICENSE).

SoloGit is an independent project and is not affiliated with or endorsed by the Git project or Software Freedom Conservancy.
