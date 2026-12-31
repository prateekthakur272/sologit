# User manual

Step-by-step guide for day-to-day work in SoloGit.

## Managing changes

1. Switch to the **Changes** tab.
2. Use the **List / Tree** toggle to view flat paths or nested directories.
   - In **Tree** mode, single-child folder chains are compacted (`apps/sologit_app/lib`).
   - Use **Expand All** / **Collapse All** in the header to manage deep trees.
   - Hover a folder row and click **`+`** / **`−`** to stage or unstage everything inside it.
3. Hover a file row to **Stage** (`+`), **Unstage** (`−`), or **Discard** (trash icon on unstaged/untracked files).
4. Right-click any file for **Copy Relative Path**, **Show in Finder / Explorer**, **Stage / Unstage**, or **Discard Changes**.

![SoloGit Changes view in Tree mode](screenshots/changes-unified.png)

## Inspecting diffs

- Click any staged or unstaged file to open its diff in the right pane.
- Toggle **Unified** or **Side by Side** in the diff panel header.
- Binary files and oversized diffs (>1 MB or >5,000 lines) display safe placeholders so the UI stays responsive.

## Committing, amending, and undoing

- Enter a required **Commit summary** and optional extended description in the bottom-right composer.
- Toggle **Amend HEAD** to rewrite the most recent commit.
- Click **Undo** to soft-reset `HEAD~1`, leaving the previous commit's changes staged in the index.

## Working with branches

- Open **Current Branch** in the top bar and click **New Branch** to create and switch to a new branch.
- Click any local branch row to switch to it.
- Hover a non-current local branch and click the **Merge** icon to merge it into your current branch (`--no-edit`), or the **Trash** icon to delete it.

![Branch panel with filter, New Branch, and merge actions](screenshots/branches.png)

## Working with stashes

- In the **Stashes** tab, click **New Stash** to save current tracked and untracked changes with a message.
- Click any stash row to preview its diff (`git stash show -p`) in the right pane.
- Hover a stash row to **Apply** (keep on stack), **Pop** (apply and remove), or **Drop** (delete permanently).

![Stashes tab with Branch, Apply, Pop, and delete actions](screenshots/stashes.png)

## Syncing with remotes

- Use the top-bar **Fetch** (`--all --prune`), **Pull** (`--ff-only`), and **Push** buttons.
- When a branch has an upstream tracking branch, ahead/behind counts (`↑N ↓M`) appear in the branch pill.
- If you push a local branch without an upstream, SoloGit prompts you to **Publish Branch** (`git push --set-upstream origin <branch>`).

## Inspecting commit history

- Switch to the **History** tab to browse the virtualized commit graph.
- Click any commit to view its changed files in the **FILES** strip above the diff viewer and its GPG/SSH signature status badge.
- Click a file in **FILES** to inspect that file's diff.
- Use the **Cherry-pick** or **Revert** buttons below the file list.
- Scroll to the bottom and click **Load more commits** if additional history exists.

![SoloGit Commit Graph and Side-by-Side Diff](screenshots/commit-graph.png)

## Worktrees

- Click any tab in the **WORKTREES** bar to open that worktree.
- Click **Worktree** at the end of the bar to attach a new linked worktree for an existing branch.
- Hover a non-main worktree and click the **Trash** icon to remove it.
