use std::path::Path;

use crate::cli::run_git;
use crate::error::{AppError, Result};

/// Creates a new branch at `start_point` (or HEAD when empty) and switches to it if `checkout` is true.
pub async fn create_branch(
    workdir: &Path,
    name: &str,
    start_point: Option<&str>,
    checkout: bool,
) -> Result<()> {
    let name = name.trim();
    if name.is_empty() {
        return Err(AppError::InvalidArgument(
            "Branch name cannot be empty".to_string(),
        ));
    }
    if name.starts_with('-') {
        return Err(AppError::InvalidArgument(
            "Branch name cannot start with '-'".to_string(),
        ));
    }
    if checkout {
        let mut args = vec!["checkout", "-b", name];
        if let Some(sp) = start_point.map(str::trim).filter(|s| !s.is_empty()) {
            args.push("--");
            args.push(sp);
        }
        run_git(workdir, &args).await?;
    } else {
        let mut args = vec!["branch", "--", name];
        if let Some(sp) = start_point.map(str::trim).filter(|s| !s.is_empty()) {
            args.push(sp);
        }
        run_git(workdir, &args).await?;
    }
    Ok(())
}

/// Switches HEAD to an existing local branch safely.
pub async fn switch_branch(workdir: &Path, name: &str) -> Result<()> {
    let name = name.trim();
    if name.is_empty() {
        return Err(AppError::InvalidArgument(
            "Branch name cannot be empty".to_string(),
        ));
    }
    run_git(workdir, &["switch", "--", name]).await?;
    Ok(())
}

/// Deletes a local branch (uses `-D` when `force` is true, `-d` otherwise).
pub async fn delete_branch(workdir: &Path, name: &str, force: bool) -> Result<()> {
    let name = name.trim();
    if name.is_empty() {
        return Err(AppError::InvalidArgument(
            "Branch name cannot be empty".to_string(),
        ));
    }
    let flag = if force { "-D" } else { "-d" };
    run_git(workdir, &["branch", flag, "--", name]).await?;
    Ok(())
}

/// Renames a local branch from `old_name` to `new_name`.
pub async fn rename_branch(workdir: &Path, old_name: &str, new_name: &str) -> Result<()> {
    let old_name = old_name.trim();
    let new_name = new_name.trim();
    if old_name.is_empty()
        || new_name.is_empty()
        || old_name.starts_with('-')
        || new_name.starts_with('-')
    {
        return Err(AppError::InvalidArgument(
            "Valid old and new branch names are required".to_string(),
        ));
    }
    run_git(workdir, &["branch", "-m", "--", old_name, new_name]).await?;
    Ok(())
}

/// Merges a branch into HEAD using `--no-edit`.
pub async fn merge_branch(workdir: &Path, name: &str) -> Result<String> {
    let name = name.trim();
    if name.is_empty() || name.starts_with('-') {
        return Err(AppError::InvalidArgument("Invalid branch name".to_string()));
    }
    let out = run_git(workdir, &["merge", "--no-edit", "--", name]).await?;
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

/// Squash-merges a branch into the staging area without creating a commit.
pub async fn merge_squash(workdir: &Path, name: &str) -> Result<String> {
    let name = name.trim();
    if name.is_empty() || name.starts_with('-') {
        return Err(AppError::InvalidArgument("Invalid branch name".to_string()));
    }
    let out = run_git(workdir, &["merge", "--squash", "--", name]).await?;
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

/// Adds a new linked worktree at `target_path` for `branch`.
pub async fn create_worktree(workdir: &Path, target_path: &str, branch: &str) -> Result<()> {
    let target = target_path.trim();
    let branch = branch.trim();
    if target.is_empty() || branch.is_empty() || branch.starts_with('-') {
        return Err(AppError::InvalidArgument(
            "Worktree path and valid branch name are required".to_string(),
        ));
    }
    run_git(workdir, &["worktree", "add", "--", target, branch]).await?;
    Ok(())
}

/// Removes a linked worktree at `target_path`.
pub async fn remove_worktree(workdir: &Path, target_path: &str, force: bool) -> Result<()> {
    let target = target_path.trim();
    if target.is_empty() {
        return Err(AppError::InvalidArgument(
            "Worktree path cannot be empty".to_string(),
        ));
    }
    if force {
        run_git(workdir, &["worktree", "remove", "--force", "--", target]).await?;
    } else {
        run_git(workdir, &["worktree", "remove", "--", target]).await?;
    }
    Ok(())
}
