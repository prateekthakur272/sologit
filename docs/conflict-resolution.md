# Conflict resolution

SoloGit detects unmerged files automatically and displays them in the **Conflicts** tab in the center pane (with a live badge count).

## Viewing conflicts

When a merge or rebase stops on conflicts:

1. Switch to the **Conflicts** tab.
2. Select any conflicted file from the horizontal file strip.
3. SoloGit parses `<<<<<<<`, optional `|||||||` (diff3), `=======`, and `>>>>>>>` markers into individual conflict cards showing **OURS**, **BASE** (when present), and **THEIRS** side by side.

![3-Way Conflict Resolver in SoloGit](screenshots/conflicts.png)

## Per-block resolution

Each conflict card has three one-click buttons:

- **Accept Ours**: keep only the `HEAD` / current branch side.
- **Accept Theirs**: keep only the incoming branch side.
- **Keep Both**: keep ours followed by theirs.

When the last conflict marker in a file is resolved, SoloGit automatically stages the file (`git add -- <path>`).

## Auto-Resolve All

The toolbar at the top of the **Conflicts** tab lets you batch-resolve all conflicted files at once:

| Strategy | Behavior |
| --- | --- |
| **Smart** | Resolves identical sides, empty-side additions/deletions, and base-unchanged sides automatically; leaves ambiguous conflicts untouched for manual review |
| **All Ours** | Resolves every conflict block using the current (`HEAD`) side |
| **All Theirs** | Resolves every conflict block using the incoming side |
| **Keep Both** | Keeps ours followed by theirs for every block |

After running **Auto-Resolve All**, a toast reports how many conflict blocks were resolved and how many files (if any) still need manual attention.

## Merge and rebase recovery

- **Abort Merge**: runs `git merge --abort` to return to the pre-merge state.
- **Continue Rebase**: runs `git -c core.editor=true rebase --continue` after resolving conflicts.
- **Abort Rebase**: runs `git rebase --abort` to restore the original branch state.
