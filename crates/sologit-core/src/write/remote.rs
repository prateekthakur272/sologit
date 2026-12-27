use std::path::Path;
use std::time::Duration;

use crate::cli::run_git_raw;
use crate::error::Result;

const REMOTE_TIMEOUT_SECS: u64 = 120;

/// Fetches updates from the configured remote (defaults to `--all --prune` when `remote` is None).
pub async fn fetch_remote(workdir: &Path, remote: Option<&str>) -> Result<String> {
    let out = match remote.map(str::trim).filter(|s| !s.is_empty()) {
        Some(r) => {
            run_git_raw(
                Some(workdir),
                &["fetch", "--prune", "--", r],
                Duration::from_secs(REMOTE_TIMEOUT_SECS),
                None,
            )
            .await?
        }
        None => {
            run_git_raw(
                Some(workdir),
                &["fetch", "--all", "--prune"],
                Duration::from_secs(REMOTE_TIMEOUT_SECS),
                None,
            )
            .await?
        }
    };
    let msg = String::from_utf8_lossy(&out.stderr).trim().to_string();
    Ok(if msg.is_empty() {
        "Fetched latest changes".to_string()
    } else {
        msg
    })
}

/// Pulls updates from upstream using `--ff-only` by default for safety.
pub async fn pull_remote(workdir: &Path) -> Result<String> {
    let out = run_git_raw(
        Some(workdir),
        &["pull", "--ff-only"],
        Duration::from_secs(REMOTE_TIMEOUT_SECS),
        None,
    )
    .await?;
    let stdout = String::from_utf8_lossy(&out.stdout).trim().to_string();
    Ok(if stdout.is_empty() {
        "Already up to date".to_string()
    } else {
        stdout
    })
}

/// Initializes a new Git repository at `path`.
pub async fn init_repo(path: &Path) -> Result<()> {
    std::fs::create_dir_all(path)?;
    run_git_raw(
        Some(path),
        &["init"],
        Duration::from_secs(30),
        None,
    )
    .await?;
    Ok(())
}

/// Clones a repository from `url` into `destination`.
pub async fn clone_repo(url: &str, destination: &Path) -> Result<()> {
    let url = url.trim();
    if url.is_empty() || url.starts_with('-') {
        return Err(crate::error::AppError::InvalidArgument(
            "Invalid repository URL".to_string(),
        ));
    }
    let dest = destination.to_string_lossy();
    run_git_raw(
        None,
        &["clone", "--", url, dest.as_ref()],
        Duration::from_secs(300),
        None,
    )
    .await?;
    Ok(())
}

/// Pushes current branch to its upstream remote (setting upstream automatically if requested).
pub async fn push_remote(workdir: &Path, set_upstream: bool, branch: Option<&str>) -> Result<String> {
    let mut args = vec!["push"];
    if set_upstream {
        args.push("--set-upstream");
        args.push("origin");
        if let Some(b) = branch.map(str::trim).filter(|s| !s.is_empty()) {
            args.push(b);
        }
    }
    let out = run_git_raw(
        Some(workdir),
        &args,
        Duration::from_secs(REMOTE_TIMEOUT_SECS),
        None,
    )
    .await?;
    let msg = String::from_utf8_lossy(&out.stderr).trim().to_string();
    Ok(if msg.is_empty() {
        "Pushed successfully".to_string()
    } else {
        msg
    })
}

/// Force-pushes the current branch safely using `--force-with-lease`.
pub async fn push_force_with_lease(workdir: &Path, branch: Option<&str>) -> Result<String> {
    let mut args = vec!["push", "--force-with-lease"];
    if let Some(b) = branch.map(str::trim).filter(|s| !s.is_empty()) {
        if b.starts_with('-') {
            return Err(crate::error::AppError::InvalidArgument(
                "Invalid branch name".to_string(),
            ));
        }
        args.push("origin");
        args.push(b);
    }
    let out = run_git_raw(
        Some(workdir),
        &args,
        Duration::from_secs(REMOTE_TIMEOUT_SECS),
        None,
    )
    .await?;
    let msg = String::from_utf8_lossy(&out.stderr).trim().to_string();
    Ok(if msg.is_empty() {
        "Force-pushed with lease".to_string()
    } else {
        msg
    })
}
