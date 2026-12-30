use std::path::Path;

use crate::cli::run_git;
use crate::error::{AppError, Result};
use crate::model::RepoIdentity;

async fn git_config_get(workdir: &Path, key: &str) -> String {
    match run_git(workdir, &["config", "--get", key]).await {
        Ok(out) => String::from_utf8_lossy(&out.stdout).trim().to_string(),
        Err(_) => String::new(),
    }
}

/// Reads the effective `user.name`, `user.email`, and `core.sshCommand` for a repository.
pub async fn read_repo_identity(workdir: &Path) -> Result<RepoIdentity> {
    let name = git_config_get(workdir, "user.name").await;
    let email = git_config_get(workdir, "user.email").await;
    let ssh_command = git_config_get(workdir, "core.sshCommand").await;
    Ok(RepoIdentity {
        name,
        email,
        ssh_command,
    })
}

/// Applies a profile strictly to **local** `.git/config` (never modifies global `~/.gitconfig`).
/// If `ssh_key_path` is provided, sets `core.sshCommand` to use that key with `IdentitiesOnly=yes`.
/// If `ssh_key_path` is empty, leaves any unset local override clean.
pub async fn apply_repo_identity(
    workdir: &Path,
    name: &str,
    email: &str,
    ssh_key_path: Option<&str>,
) -> Result<()> {
    let name = name.trim();
    let email = email.trim();
    if name.is_empty() || email.is_empty() {
        return Err(AppError::InvalidArgument(
            "Profile name and email are required".to_string(),
        ));
    }

    run_git(workdir, &["config", "--local", "user.name", name]).await?;
    run_git(workdir, &["config", "--local", "user.email", email]).await?;

    if let Some(key) = ssh_key_path.map(str::trim).filter(|s| !s.is_empty()) {
        if key.contains('\n') || key.contains('\r') || key.contains('"') {
            return Err(AppError::InvalidArgument(
                "Invalid SSH key path".to_string(),
            ));
        }
        let cmd = format!("ssh -i \"{key}\" -o IdentitiesOnly=yes");
        run_git(workdir, &["config", "--local", "core.sshCommand", &cmd]).await?;
    } else {
        // Best-effort unset local sshCommand if switching back to a profile without one.
        let _ = run_git(
            workdir,
            &["config", "--local", "--unset", "core.sshCommand"],
        )
        .await;
    }

    Ok(())
}
