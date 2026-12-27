# Troubleshooting

## "Git executable was not found on PATH"

SoloGit uses your system `git` binary for mutations (staging, commits, branches, stashes, remotes, rebase). Install Git and confirm it works in a terminal:

```bash
git --version
```

On macOS, running `xcode-select --install` provides Apple Git.

## Push fails with "no upstream branch"

When pushing a new local branch that has no tracking branch, SoloGit prompts to **Publish Branch** (`git push --set-upstream origin <branch>`). Accept the prompt to configure upstream tracking automatically.

## Remote operations fail with authentication errors

SoloGit sets `GIT_TERMINAL_PROMPT=0` so background subprocesses never hang waiting for interactive passwords. Configure your SSH agent or Git credential helper (for example macOS Keychain or Git Credential Manager) so `git fetch` / `git push` work non-interactively in your terminal.

## CargoKit macOS build: "Unable to find bundle for dynamic library"

CargoKit searches for `lib<packageName>.a` literally without normalizing hyphens. The bridge crate package name in `crates/sologit-bridge/Cargo.toml` must remain `sologit_bridge` (underscore).

## Regenerating `flutter_rust_bridge` bindings

Whenever you change a `pub` function or DTO in `crates/sologit-bridge/src/api/`, regenerate the Dart bindings:

```bash
flutter_rust_bridge_codegen generate
```

## Logs and local data

SoloGit stores all configuration, session state, and logs in `~/.sologit/`:

- `settings.json` — preferences (theme, font size, diff layout, Changes view mode)
- `state.json` — recent repositories, active repo, sidebar & split ratios
- `prefs.json` — small flags (such as dismissed update version)
- `window.json` — last window size, position, and maximized state
- `sologit.log` — rotating application log (capped at ~1 MB; previous log moved to `sologit.log.old`)

To reset app preferences safely without touching any Git repositories, open **Preferences → Data → Reset preferences** or remove `~/.sologit/settings.json`.
