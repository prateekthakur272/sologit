use std::path::Path;

use crate::cli::run_git;
use crate::error::{AppError, Result};
use crate::model::RepoIdentity;

async fn git_config_get(workdir: &Path, scope: Option<&str>, key: &str) -> String {
    let args: Vec<&str> = match scope {
        Some(s) => vec!["config", s, "--get", key],
        None => vec!["config", "--get", key],
    };
    match run_git(workdir, &args).await {
        Ok(out) => String::from_utf8_lossy(&out.stdout).trim().to_string(),
        Err(_) => String::new(),
    }
}

async fn git_config_unset_local(workdir: &Path, key: &str) {
    let _ = run_git(workdir, &["config", "--local", "--unset", key]).await;
}

/// Expands a leading `~`, `~/`, or `~\` using `HOME` (or `USERPROFILE` on Windows).
pub fn expand_home_path(raw: &str) -> String {
    let trimmed = raw.trim();
    if (trimmed == "~" || trimmed.starts_with("~/") || trimmed.starts_with("~\\"))
        && let Some(home) = std::env::var_os("HOME")
            .or_else(|| std::env::var_os("USERPROFILE"))
            .filter(|h| !h.is_empty())
    {
        let rest = trimmed
            .strip_prefix("~/")
            .or_else(|| trimmed.strip_prefix("~\\"))
            .unwrap_or("");
        if rest.is_empty() {
            return home.to_string_lossy().into_owned();
        }
        return Path::new(&home).join(rest).to_string_lossy().into_owned();
    }
    trimmed.to_string()
}

/// Checks whether a key path (supporting `~/` expansion) resolves to an existing regular file.
pub fn key_file_exists(raw: &str) -> bool {
    let expanded = expand_home_path(raw);
    if expanded.is_empty() {
        return false;
    }
    Path::new(&expanded).is_file()
}

fn validate_no_control_chars(value: &str, label: &str) -> Result<()> {
    if value.chars().any(|c| c == '\n' || c == '\r' || c == '\0') {
        return Err(AppError::InvalidArgument(format!(
            "{label} contains invalid control characters"
        )));
    }
    Ok(())
}

fn validate_email(email: &str) -> Result<()> {
    validate_no_control_chars(email, "Email")?;
    if email.chars().any(char::is_whitespace) {
        return Err(AppError::InvalidArgument(
            "Email cannot contain spaces".to_string(),
        ));
    }
    let Some((local, domain)) = email.split_once('@') else {
        return Err(AppError::InvalidArgument(
            "Email must contain an '@' symbol".to_string(),
        ));
    };
    if local.is_empty() || domain.is_empty() || domain.contains('@') {
        return Err(AppError::InvalidArgument(
            "Email address format is invalid".to_string(),
        ));
    }
    if !domain.contains('.') && !domain.eq_ignore_ascii_case("localhost") {
        return Err(AppError::InvalidArgument(
            "Email domain must include a '.' (e.g. example.com)".to_string(),
        ));
    }
    Ok(())
}

fn validate_and_expand_key_path(raw: &str, label: &str) -> Result<String> {
    let trimmed = raw.trim();
    validate_no_control_chars(trimmed, label)?;
    if trimmed.contains('"') || trimmed.contains('`') || trimmed.contains('$') {
        return Err(AppError::InvalidArgument(format!(
            "{label} contains disallowed characters"
        )));
    }
    Ok(expand_home_path(trimmed))
}

fn quote_posix_arg(value: &str) -> String {
    let escaped = value.replace('\'', "'\\''");
    format!("'{escaped}'")
}

/// Reads the effective identity and signing config for a repository, plus whether it is set locally.
pub async fn read_repo_identity(workdir: &Path) -> Result<RepoIdentity> {
    let name = git_config_get(workdir, None, "user.name").await;
    let email = git_config_get(workdir, None, "user.email").await;
    let ssh_command = git_config_get(workdir, None, "core.sshCommand").await;
    let signing_key = git_config_get(workdir, None, "user.signingkey").await;
    let gpg_format = git_config_get(workdir, None, "gpg.format").await;
    let gpg_sign_raw = git_config_get(workdir, None, "commit.gpgsign").await;
    let gpg_sign = matches!(
        gpg_sign_raw.to_ascii_lowercase().as_str(),
        "true" | "yes" | "1" | "on"
    );

    let local_name = git_config_get(workdir, Some("--local"), "user.name").await;
    let local_email = git_config_get(workdir, Some("--local"), "user.email").await;
    let is_local = !local_name.is_empty() || !local_email.is_empty();

    Ok(RepoIdentity {
        name,
        email,
        ssh_command,
        signing_key,
        gpg_format,
        gpg_sign,
        is_local,
    })
}

/// Applies a profile strictly to **local** `.git/config` (never modifies global `~/.gitconfig`).
/// - Expands `~` in SSH key paths (and SSH signing key paths) because shells do not expand `~` inside quotes.
/// - Sets `core.sshCommand` with `IdentitiesOnly=yes` when `ssh_key_path` is provided, or unsets any local override.
/// - Sets `user.signingkey`, `gpg.format`, and `commit.gpgsign = true` when `signing_key` is provided, or unsets local overrides.
pub async fn apply_repo_identity(
    workdir: &Path,
    name: &str,
    email: &str,
    ssh_key_path: Option<&str>,
    signing_key: Option<&str>,
    signing_format: Option<&str>,
) -> Result<()> {
    let name = name.trim();
    let email = email.trim();
    if name.is_empty() || email.is_empty() {
        return Err(AppError::InvalidArgument(
            "Profile name and email are required".to_string(),
        ));
    }
    validate_no_control_chars(name, "Profile name")?;
    validate_email(email)?;

    let ssh_cmd = match ssh_key_path.map(str::trim).filter(|s| !s.is_empty()) {
        Some(key) => {
            let expanded = validate_and_expand_key_path(key, "SSH key path")?;
            let normalized = if cfg!(windows) {
                expanded.replace('\\', "/")
            } else {
                expanded
            };
            Some(format!(
                "ssh -i {} -o IdentitiesOnly=yes",
                quote_posix_arg(&normalized)
            ))
        }
        None => None,
    };

    let signing = match signing_key.map(str::trim).filter(|s| !s.is_empty()) {
        Some(raw_key) => {
            let format = match signing_format
                .map(|s| s.trim().to_ascii_lowercase())
                .as_deref()
            {
                Some("ssh") => "ssh",
                Some("openpgp") | Some("gpg") | Some("") | None => "openpgp",
                Some(other) => {
                    return Err(AppError::InvalidArgument(format!(
                        "Unsupported signing format: {other}"
                    )));
                }
            };
            let key = if format == "ssh" {
                validate_and_expand_key_path(raw_key, "Signing key path")?
            } else {
                validate_no_control_chars(raw_key, "Signing key")?;
                raw_key.to_string()
            };
            Some((key, format))
        }
        None => None,
    };

    run_git(workdir, &["config", "--local", "user.name", name]).await?;
    run_git(workdir, &["config", "--local", "user.email", email]).await?;

    if let Some(cmd) = ssh_cmd {
        run_git(workdir, &["config", "--local", "core.sshCommand", &cmd]).await?;
    } else {
        git_config_unset_local(workdir, "core.sshCommand").await;
    }

    if let Some((key, format)) = signing {
        run_git(workdir, &["config", "--local", "user.signingkey", &key]).await?;
        run_git(workdir, &["config", "--local", "gpg.format", format]).await?;
        run_git(workdir, &["config", "--local", "commit.gpgsign", "true"]).await?;
    } else {
        git_config_unset_local(workdir, "user.signingkey").await;
        git_config_unset_local(workdir, "gpg.format").await;
        git_config_unset_local(workdir, "commit.gpgsign").await;
    }

    Ok(())
}

/// Removes local identity, SSH command, and commit-signing overrides from `.git/config`.
pub async fn clear_repo_identity(workdir: &Path) -> Result<()> {
    for key in [
        "user.name",
        "user.email",
        "core.sshCommand",
        "user.signingkey",
        "gpg.format",
        "commit.gpgsign",
    ] {
        git_config_unset_local(workdir, key).await;
    }
    Ok(())
}
