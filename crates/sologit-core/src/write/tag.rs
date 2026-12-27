use std::path::Path;
use std::time::Duration;

use crate::cli::{run_git, run_git_raw};
use crate::error::{AppError, Result};

const REMOTE_TIMEOUT_SECS: u64 = 120;

/// Creates a lightweight or annotated tag at `target` (defaults to `HEAD`).
pub async fn create_tag(
    workdir: &Path,
    name: &str,
    target: Option<&str>,
    message: Option<&str>,
) -> Result<()> {
    let name = name.trim();
    if name.is_empty() || name.starts_with('-') {
        return Err(AppError::InvalidArgument(
            "Invalid tag name".to_string(),
        ));
    }
    let mut args = vec!["tag"];
    let msg = message.map(str::trim).filter(|s| !s.is_empty());
    if let Some(m) = msg {
        args.push("-a");
        args.push(name);
        args.push("-m");
        args.push(m);
    } else {
        args.push(name);
    }
    if let Some(t) = target.map(str::trim).filter(|s| !s.is_empty()) {
        args.push("--");
        args.push(t);
    }
    run_git(workdir, &args).await?;
    Ok(())
}

/// Deletes a local tag by name.
pub async fn delete_tag(workdir: &Path, name: &str) -> Result<()> {
    let name = name.trim();
    if name.is_empty() || name.starts_with('-') {
        return Err(AppError::InvalidArgument(
            "Invalid tag name".to_string(),
        ));
    }
    run_git(workdir, &["tag", "-d", "--", name]).await?;
    Ok(())
}

/// Pushes a single tag to `origin`.
pub async fn push_tag(workdir: &Path, name: &str) -> Result<String> {
    let name = name.trim();
    if name.is_empty() || name.starts_with('-') {
        return Err(AppError::InvalidArgument(
            "Invalid tag name".to_string(),
        ));
    }
    let out = run_git_raw(
        Some(workdir),
        &["push", "origin", "--", name],
        Duration::from_secs(REMOTE_TIMEOUT_SECS),
        None,
    )
    .await?;
    let msg = String::from_utf8_lossy(&out.stderr).trim().to_string();
    Ok(if msg.is_empty() {
        format!("Pushed tag {name}")
    } else {
        msg
    })
}
