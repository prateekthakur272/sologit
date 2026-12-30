use std::path::Path;

use crate::cli::run_git;
use crate::error::{AppError, Result};
use crate::model::CommitResult;

/// Stages a single file safely using `--` before user-controlled path.
pub async fn stage_file(workdir: &Path, path: &str) -> Result<()> {
    run_git(workdir, &["add", "--", path]).await?;
    Ok(())
}

/// Unstages a single file safely (handles both unborn HEAD and normal repos).
pub async fn unstage_file(workdir: &Path, path: &str) -> Result<()> {
    let has_head = run_git(workdir, &["rev-parse", "--verify", "HEAD"])
        .await
        .is_ok();
    if has_head {
        run_git(workdir, &["reset", "HEAD", "--", path]).await?;
    } else {
        run_git(workdir, &["rm", "--cached", "--", path]).await?;
    }
    Ok(())
}

/// Stages all tracked and untracked changes.
pub async fn stage_all(workdir: &Path) -> Result<()> {
    run_git(workdir, &["add", "-A"]).await?;
    Ok(())
}

/// Unstages all staged changes.
pub async fn unstage_all(workdir: &Path) -> Result<()> {
    let has_head = run_git(workdir, &["rev-parse", "--verify", "HEAD"])
        .await
        .is_ok();
    if has_head {
        run_git(workdir, &["reset", "HEAD"]).await?;
    } else {
        run_git(workdir, &["rm", "-r", "--cached", "--", "."]).await?;
    }
    Ok(())
}

/// Stages multiple files safely in one invocation using `--`.
pub async fn stage_files(workdir: &Path, paths: &[String]) -> Result<()> {
    if paths.is_empty() {
        return Ok(());
    }
    let mut args = vec!["add", "--"];
    for p in paths {
        args.push(p.as_str());
    }
    run_git(workdir, &args).await?;
    Ok(())
}

/// Unstages multiple files safely in one invocation using `--`.
pub async fn unstage_files(workdir: &Path, paths: &[String]) -> Result<()> {
    if paths.is_empty() {
        return Ok(());
    }
    let has_head = run_git(workdir, &["rev-parse", "--verify", "HEAD"])
        .await
        .is_ok();
    let mut args = if has_head {
        vec!["reset", "HEAD", "--"]
    } else {
        vec!["rm", "--cached", "--"]
    };
    for p in paths {
        args.push(p.as_str());
    }
    run_git(workdir, &args).await?;
    Ok(())
}

/// Soft-resets the most recent commit (`git reset --soft HEAD~1`), keeping changes staged.
pub async fn undo_last_commit(workdir: &Path) -> Result<()> {
    let has_parent = run_git(workdir, &["rev-parse", "--verify", "HEAD~1"])
        .await
        .is_ok();
    if has_parent {
        run_git(workdir, &["reset", "--soft", "HEAD~1"]).await?;
    } else {
        // Root commit: remove HEAD ref while keeping index staged.
        run_git(workdir, &["update-ref", "-d", "HEAD"]).await?;
    }
    Ok(())
}

/// Discards unstaged changes for a single file (removes untracked files safely).
pub async fn discard_file(workdir: &Path, path: &str, is_untracked: bool) -> Result<()> {
    if is_untracked {
        run_git(workdir, &["clean", "-f", "--", path]).await?;
    } else {
        run_git(workdir, &["checkout", "--", path]).await?;
    }
    Ok(())
}

/// Discards all unstaged tracked changes and removes untracked files.
pub async fn discard_all(workdir: &Path) -> Result<()> {
    run_git(workdir, &["checkout", "--", "."]).await?;
    run_git(workdir, &["clean", "-fd"]).await?;
    Ok(())
}

/// Cherry-picks a commit onto HEAD.
pub async fn cherry_pick_commit(workdir: &Path, commit_id: &str) -> Result<()> {
    run_git(workdir, &["cherry-pick", "--", commit_id.trim()]).await?;
    Ok(())
}

/// Reverts a commit with `--no-edit`.
pub async fn revert_commit(workdir: &Path, commit_id: &str) -> Result<()> {
    run_git(workdir, &["revert", "--no-edit", "--", commit_id.trim()]).await?;
    Ok(())
}

/// Resets the current branch HEAD to `commit_id` using `soft`, `mixed`, or `hard`.
pub async fn reset_to_commit(workdir: &Path, commit_id: &str, mode: &str) -> Result<()> {
    let id = commit_id.trim();
    if id.is_empty() || id.starts_with('-') {
        return Err(AppError::InvalidArgument("Invalid commit ID".to_string()));
    }
    let flag = match mode {
        "soft" => "--soft",
        "mixed" => "--mixed",
        "hard" => "--hard",
        _ => {
            return Err(AppError::InvalidArgument(format!(
                "Invalid reset mode: {mode}"
            )));
        }
    };
    run_git(workdir, &["reset", flag, id]).await?;
    Ok(())
}

/// Creates a commit (or amends HEAD) using native `git commit` so hooks, signing, and config apply.
pub async fn commit_changes(
    workdir: &Path,
    subject: &str,
    body: &str,
    amend: bool,
) -> Result<CommitResult> {
    let subject = subject.trim();
    if subject.is_empty() {
        return Err(AppError::InvalidArgument(
            "Commit message subject cannot be empty".to_string(),
        ));
    }

    let mut args = vec!["commit", "-m", subject];
    let body_trimmed = body.trim();
    if !body_trimmed.is_empty() {
        args.push("-m");
        args.push(body_trimmed);
    }
    if amend {
        args.push("--amend");
    }

    run_git(workdir, &args).await?;

    let sha_out = run_git(workdir, &["rev-parse", "HEAD"]).await?;
    let commit_id = String::from_utf8_lossy(&sha_out.stdout).trim().to_string();
    let short_id = commit_id[..commit_id.len().min(7)].to_string();

    Ok(CommitResult {
        commit_id,
        short_id,
        summary: subject.to_string(),
    })
}
