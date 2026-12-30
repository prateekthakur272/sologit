use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use chrono::Utc;
use notify::{EventKind, RecursiveMode};
use notify_debouncer_full::{DebounceEventResult, new_debouncer};

use crate::error::{AppError, Result};
use crate::model::WatchEvent;

/// Returns true if a changed path should trigger a UI refresh.
/// Ignores `.git/objects` write storms and skips refreshes while `.git/index.lock` exists.
fn should_emit(path: &Path, git_dir: &Path) -> bool {
    if git_dir.join("index.lock").exists() {
        return false;
    }
    if let Ok(rel) = path.strip_prefix(git_dir) {
        let mut comps = rel.components();
        if let Some(first) = comps.next() {
            let name = first.as_os_str().to_string_lossy();
            if name == "objects" || name == "logs" {
                return false;
            }
            return name == "HEAD" || name == "index" || name == "refs" || name == "packed-refs";
        }
        return false;
    }
    // Worktree path: ignore `.git/` internals not handled above.
    !path.components().any(|c| c.as_os_str() == ".git")
}

/// Runs a debounced (~200ms) filesystem watcher on the repository's `.git` metadata and working tree.
/// Blocks until `cancel` is set to `true` or the watcher errors out.
pub fn watch_repository(
    repo_workdir: PathBuf,
    git_dir: PathBuf,
    cancel: Arc<AtomicBool>,
    mut on_event: impl FnMut(WatchEvent) + Send + 'static,
) -> Result<()> {
    let (tx, rx) = std::sync::mpsc::channel();
    let repo_label = repo_workdir.to_string_lossy().to_string();

    let mut debouncer = new_debouncer(
        Duration::from_millis(200),
        None,
        move |res: DebounceEventResult| {
            let _ = tx.send(res);
        },
    )
    .map_err(|e| AppError::Watch(e.to_string()))?;

    debouncer
        .watch(&repo_workdir, RecursiveMode::Recursive)
        .map_err(|e| AppError::Watch(e.to_string()))?;

    if !git_dir.starts_with(&repo_workdir) {
        let _ = debouncer.watch(&git_dir, RecursiveMode::Recursive);
    }

    while !cancel.load(Ordering::Relaxed) {
        match rx.recv_timeout(Duration::from_millis(150)) {
            Ok(Ok(events)) => {
                let mut emit = false;
                for ev in events {
                    if matches!(ev.event.kind, EventKind::Access(_)) {
                        continue;
                    }
                    if ev.event.paths.iter().any(|p| should_emit(p, &git_dir)) {
                        emit = true;
                        break;
                    }
                }
                if emit {
                    on_event(WatchEvent {
                        repo_path: repo_label.clone(),
                        reason: "fs_change".to_string(),
                        timestamp_ms: Utc::now().timestamp_millis(),
                    });
                }
            }
            Ok(Err(_)) => {}
            Err(std::sync::mpsc::RecvTimeoutError::Timeout) => continue,
            Err(std::sync::mpsc::RecvTimeoutError::Disconnected) => break,
        }
    }

    Ok(())
}
