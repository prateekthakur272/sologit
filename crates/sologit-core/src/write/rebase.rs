use std::path::Path;

use crate::cli::run_git;
use crate::error::{AppError, Result};

/// Starts a rebase onto `target_ref`.
pub async fn start_rebase(workdir: &Path, target_ref: &str) -> Result<String> {
    let r = target_ref.trim();
    if r.is_empty() || r.starts_with('-') {
        return Err(AppError::InvalidArgument(
            "Invalid rebase target".to_string(),
        ));
    }
    let out = run_git(workdir, &["rebase", "--", r]).await?;
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

/// Continues an in-progress rebase without opening an interactive editor.
pub async fn continue_rebase(workdir: &Path) -> Result<String> {
    let out = run_git(workdir, &["-c", "core.editor=true", "rebase", "--continue"]).await?;
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

/// Aborts an in-progress rebase.
pub async fn abort_rebase(workdir: &Path) -> Result<()> {
    run_git(workdir, &["rebase", "--abort"]).await?;
    Ok(())
}

/// Skips the current commit during a rebase.
pub async fn skip_rebase(workdir: &Path) -> Result<String> {
    let out = run_git(workdir, &["rebase", "--skip"]).await?;
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

/// Aborts an in-progress merge.
pub async fn abort_merge(workdir: &Path) -> Result<()> {
    run_git(workdir, &["merge", "--abort"]).await?;
    Ok(())
}

/// Aborts an in-progress cherry-pick.
pub async fn abort_cherry_pick(workdir: &Path) -> Result<()> {
    run_git(workdir, &["cherry-pick", "--abort"]).await?;
    Ok(())
}

/// Aborts an in-progress revert.
pub async fn abort_revert(workdir: &Path) -> Result<()> {
    run_git(workdir, &["revert", "--abort"]).await?;
    Ok(())
}
