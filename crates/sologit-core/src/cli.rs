use std::path::Path;
use std::process::Stdio;
use std::time::Duration;

use tokio::process::Command;
use tokio::sync::watch;

use crate::error::{AppError, Result};

/// Default timeout for local git commands.
pub const DEFAULT_TIMEOUT_SECS: u64 = 30;

/// Output captured from a `git` subprocess.
#[derive(Debug, Clone)]
pub struct GitOutput {
    pub stdout: Vec<u8>,
    pub stderr: Vec<u8>,
    pub status_code: Option<i32>,
}

/// Checks whether the `git` binary is available and returns its version string.
pub async fn check_git_version() -> Result<String> {
    let out = run_git_raw(None, &["--version"], Duration::from_secs(10), None).await?;
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

/// Safely executes `git` using explicit argument arrays (zero shell interpolation),
/// `GIT_TERMINAL_PROMPT=0`, optional timeout, and optional cooperative cancellation.
pub async fn run_git_raw(
    cwd: Option<&Path>,
    args: &[&str],
    timeout: Duration,
    cancel: Option<watch::Receiver<bool>>,
) -> Result<GitOutput> {
    let mut cmd = Command::new("git");
    cmd.args(args)
        .env("GIT_TERMINAL_PROMPT", "0")
        .env("LC_ALL", "C")
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);

    if let Some(dir) = cwd {
        cmd.current_dir(dir);
    }

    let child = cmd.spawn().map_err(|e| {
        if e.kind() == std::io::ErrorKind::NotFound {
            AppError::MissingGit
        } else {
            AppError::Io(e.to_string())
        }
    })?;

    let output = if let Some(mut rx) = cancel {
        tokio::select! {
            res = tokio::time::timeout(timeout, child.wait_with_output()) => {
                match res {
                    Ok(Ok(o)) => o,
                    Ok(Err(e)) => return Err(AppError::Io(e.to_string())),
                    Err(_) => return Err(AppError::Timeout(timeout.as_secs())),
                }
            }
            _ = async move {
                while !*rx.borrow() {
                    if rx.changed().await.is_err() {
                        std::future::pending::<()>().await;
                    }
                }
            } => {
                return Err(AppError::Cancelled);
            }
        }
    } else {
        match tokio::time::timeout(timeout, child.wait_with_output()).await {
            Ok(Ok(o)) => o,
            Ok(Err(e)) => return Err(AppError::Io(e.to_string())),
            Err(_) => return Err(AppError::Timeout(timeout.as_secs())),
        }
    };

    let code = output.status.code();
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        let lower = stderr.to_lowercase();
        if lower.contains("authentication failed")
            || lower.contains("permission denied (publickey)")
            || lower.contains("could not read username")
        {
            return Err(AppError::AuthFailed(stderr));
        }
        if lower.contains("not a git repository") {
            return Err(AppError::NotARepository(stderr));
        }
        return Err(AppError::Git {
            message: if stderr.is_empty() {
                format!("git exited with status {code:?}")
            } else {
                stderr.lines().next().unwrap_or(&stderr).to_string()
            },
            detail: if stderr.is_empty() {
                None
            } else {
                Some(stderr)
            },
        });
    }

    Ok(GitOutput {
        stdout: output.stdout,
        stderr: output.stderr,
        status_code: code,
    })
}

/// Convenience wrapper with default timeout and no cancel token.
pub async fn run_git(cwd: &Path, args: &[&str]) -> Result<GitOutput> {
    run_git_raw(
        Some(cwd),
        args,
        Duration::from_secs(DEFAULT_TIMEOUT_SECS),
        None,
    )
    .await
}

/// Same as `run_git`, but allows specific non-zero exit codes (e.g. `git diff --no-index` returns 1 when files differ).
pub async fn run_git_allow_exit_1(cwd: &Path, args: &[&str]) -> Result<GitOutput> {
    let mut cmd = Command::new("git");
    cmd.args(args)
        .current_dir(cwd)
        .env("GIT_TERMINAL_PROMPT", "0")
        .env("LC_ALL", "C")
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);

    let child = cmd.spawn().map_err(|e| {
        if e.kind() == std::io::ErrorKind::NotFound {
            AppError::MissingGit
        } else {
            AppError::Io(e.to_string())
        }
    })?;

    let timeout = Duration::from_secs(DEFAULT_TIMEOUT_SECS);
    let output = match tokio::time::timeout(timeout, child.wait_with_output()).await {
        Ok(Ok(o)) => o,
        Ok(Err(e)) => return Err(AppError::Io(e.to_string())),
        Err(_) => return Err(AppError::Timeout(timeout.as_secs())),
    };

    let code = output.status.code();
    if code == Some(0) || code == Some(1) {
        return Ok(GitOutput {
            stdout: output.stdout,
            stderr: output.stderr,
            status_code: code,
        });
    }

    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
    Err(AppError::Git {
        message: if stderr.is_empty() {
            format!("git exited with status {code:?}")
        } else {
            stderr.lines().next().unwrap_or(&stderr).to_string()
        },
        detail: if stderr.is_empty() {
            None
        } else {
            Some(stderr)
        },
    })
}
