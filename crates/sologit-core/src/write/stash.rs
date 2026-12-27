use std::path::Path;

use crate::cli::run_git;
use crate::error::{AppError, Result};
use crate::model::{DiffResult, StashEntry};
use crate::read::diff::parse_unified_diff;
use crate::read::graph::format_relative_time;

/// Lists stash entries using machine-readable NUL-delimited format.
pub async fn list_stashes(workdir: &Path) -> Result<Vec<StashEntry>> {
    let out = run_git(
        workdir,
        &[
            "stash",
            "list",
            "--format=%gd%x00%H%x00%gs%x00%ct%x00",
        ],
    )
    .await?;

    let text = String::from_utf8_lossy(&out.stdout);
    let mut entries = Vec::new();
    let mut fields = text.split('\0').peekable();

    while let Some(raw_ref) = fields.next() {
        let reference = raw_ref.trim();
        if reference.is_empty() {
            continue;
        }
        let id = fields.next().unwrap_or_default().trim().to_string();
        let message = fields.next().unwrap_or_default().trim().to_string();
        let ts = fields
            .next()
            .unwrap_or("0")
            .trim()
            .parse::<i64>()
            .unwrap_or(0);
        let index = reference
            .strip_prefix("stash@{")
            .and_then(|s| s.strip_suffix('}'))
            .and_then(|s| s.parse::<u32>().ok())
            .unwrap_or(entries.len() as u32);

        entries.push(StashEntry {
            index,
            reference: reference.to_string(),
            commit_id: id,
            message,
            timestamp_secs: ts,
            relative_time: format_relative_time(ts),
        });
    }

    Ok(entries)
}

/// Saves working tree (and optionally untracked) changes onto the stash stack.
pub async fn push_stash(
    workdir: &Path,
    message: Option<&str>,
    include_untracked: bool,
) -> Result<()> {
    let mut args = vec!["stash", "push"];
    if include_untracked {
        args.push("--include-untracked");
    }
    if let Some(msg) = message.map(str::trim).filter(|s| !s.is_empty()) {
        args.push("-m");
        args.push(msg);
    }
    run_git(workdir, &args).await?;
    Ok(())
}

/// Applies a stash entry without removing it from the stack.
pub async fn apply_stash(workdir: &Path, reference: &str) -> Result<()> {
    let r = reference.trim();
    if r.is_empty() {
        return Err(AppError::InvalidArgument(
            "Stash reference cannot be empty".to_string(),
        ));
    }
    run_git(workdir, &["stash", "apply", "--", r]).await?;
    Ok(())
}

/// Pops a stash entry (applies and removes it from the stack).
pub async fn pop_stash(workdir: &Path, reference: &str) -> Result<()> {
    let r = reference.trim();
    if r.is_empty() {
        return Err(AppError::InvalidArgument(
            "Stash reference cannot be empty".to_string(),
        ));
    }
    run_git(workdir, &["stash", "pop", "--", r]).await?;
    Ok(())
}

/// Creates and checks out a new branch starting from the commit where a stash was created, then pops the stash.
pub async fn stash_to_branch(workdir: &Path, branch_name: &str, reference: &str) -> Result<()> {
    let b = branch_name.trim();
    let r = reference.trim();
    if b.is_empty() || b.starts_with('-') || r.is_empty() || r.starts_with('-') {
        return Err(AppError::InvalidArgument(
            "Valid branch name and stash reference are required".to_string(),
        ));
    }
    run_git(workdir, &["stash", "branch", b, r]).await?;
    Ok(())
}

/// Drops a stash entry permanently.
pub async fn drop_stash(workdir: &Path, reference: &str) -> Result<()> {
    let r = reference.trim();
    if r.is_empty() {
        return Err(AppError::InvalidArgument(
            "Stash reference cannot be empty".to_string(),
        ));
    }
    run_git(workdir, &["stash", "drop", "--", r]).await?;
    Ok(())
}

/// Loads unified diff preview for a stash entry.
pub async fn load_stash_diff(workdir: &Path, reference: &str) -> Result<DiffResult> {
    let r = reference.trim();
    if r.is_empty() {
        return Err(AppError::InvalidArgument(
            "Stash reference cannot be empty".to_string(),
        ));
    }
    let out = run_git(
        workdir,
        &[
            "stash",
            "show",
            "-p",
            "--no-color",
            "--no-ext-diff",
            "--",
            r,
        ],
    )
    .await?;
    Ok(parse_unified_diff(r, &out.stdout))
}
