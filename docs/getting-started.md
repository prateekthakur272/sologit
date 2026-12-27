# Getting started

SoloGit is an independent, local-first desktop Git client for macOS, Windows, and Linux. Everything runs locally on your machine with no accounts, telemetry, or webviews.

## Requirements

- **Git** installed and available on your `PATH` (SoloGit checks `git --version` on startup and displays a warning banner if missing).
- Supported desktop OS: **macOS**, **Windows**, or **Linux**.

## Open, create, or clone a repository

When no repository is open, the welcome screen offers three actions:

![SoloGit welcome screen](screenshots/welcome-dark.png)

1. **Open Repository** (`⌘/Ctrl+O`): choose any existing Git repository folder on disk. SoloGit discovers the repository root safely using `gix` and remembers it in your **Repositories** sidebar list.
2. **Init Repo**: pick a folder and run `git init` to start a new repository.
3. **Clone Repo**: enter an HTTPS or SSH repository URL, pick a destination folder, and SoloGit clones it and opens it immediately.

## Your first commit

1. Open the **Changes** tab in the center pane.
2. Toggle between **List** (flat relative paths) and **Tree** (compacted, collapsible directories) in the **VIEW** bar.
3. Click a file to inspect its diff on the right (**Unified** or **Side by Side**).
4. Click **`+`** next to a file (or folder in Tree mode, or **Stage All**) to stage changes.
5. Enter a **Commit summary** (and optional description) in the pinned commit box at the bottom right and press **Commit**.

![SoloGit Changes view in Tree mode with Unified diff](screenshots/changes-unified.png)

## Live file watching

SoloGit watches `.git/HEAD`, `.git/index`, `.git/refs`, and working tree files with a ~200 ms debounce. It ignores `.git/objects` write storms during fetches and pauses refreshes while `.git/index.lock` exists. Changes made in your editor or terminal appear automatically.
