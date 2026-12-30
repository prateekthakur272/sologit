use std::collections::HashMap;
use std::fs::OpenOptions;
use std::io::Write;
use std::path::Path;
use std::time::Duration;

use crate::cli::{run_git, run_git_raw};
use crate::error::{AppError, Result};

const MAINT_TIMEOUT_SECS: u64 = 180;

/// Largest blob entry discovered in repository history.
#[derive(Debug, Clone)]
pub struct LargeFileEntry {
    pub path: String,
    pub size_bytes: u64,
    pub oid: String,
}

/// Summary returned after running `git gc`.
#[derive(Debug, Clone)]
pub struct OptimizeReport {
    pub before_summary: String,
    pub after_summary: String,
}

fn validate_rel_path(path: &str) -> Result<String> {
    let trimmed = path.trim();
    if trimmed.is_empty()
        || trimmed.starts_with('-')
        || trimmed == "."
        || trimmed == ".."
        || trimmed == ".git"
        || trimmed.starts_with(".git/")
    {
        return Err(AppError::InvalidArgument(
            "Please provide a valid relative path inside the repository".to_string(),
        ));
    }
    Ok(trimmed.to_string())
}

fn append_gitignore(workdir: &Path, entry: &str) -> Result<()> {
    let gi_path = workdir.join(".gitignore");
    let existing = std::fs::read_to_string(&gi_path).unwrap_or_default();
    if existing.lines().any(|l| l.trim() == entry) {
        return Ok(());
    }
    let mut file = OpenOptions::new()
        .create(true)
        .append(true)
        .open(&gi_path)?;
    if !existing.is_empty() && !existing.ends_with('\n') {
        writeln!(file)?;
    }
    writeln!(file, "{entry}")?;
    Ok(())
}

/// Untracks a file or directory from Git without deleting it from disk,
/// and appends it to `.gitignore`.
pub async fn untrack_and_ignore(workdir: &Path, path: &str) -> Result<()> {
    let rel = validate_rel_path(path)?;
    run_git(
        workdir,
        &["rm", "-r", "--cached", "--ignore-unmatch", "--", &rel],
    )
    .await?;
    append_gitignore(workdir, &rel)?;
    Ok(())
}

/// Permanently removes `path` from every commit reachable from `HEAD`.
/// Requires a clean tracked working tree so uncommitted work is never overwritten.
pub async fn purge_path_from_history(
    workdir: &Path,
    path: &str,
    add_to_gitignore: bool,
) -> Result<String> {
    let rel = validate_rel_path(path)?;

    // Refuse to run if tracked files have uncommitted edits.
    let status = run_git(workdir, &["status", "--porcelain", "--untracked-files=no"]).await?;
    if !String::from_utf8_lossy(&status.stdout).trim().is_empty() {
        return Err(AppError::InvalidArgument(
            "Working tree has uncommitted changes. Commit or stash them before purging history."
                .to_string(),
        ));
    }

    // Shell-escape single quotes for `git filter-branch --index-filter`.
    let escaped = rel.replace('\'', "'\\''");
    let filter_cmd = format!("git rm -rf --cached --ignore-unmatch -- '{escaped}'");

    let mut cmd = tokio::process::Command::new("git");
    cmd.current_dir(workdir)
        .env("FILTER_BRANCH_SQUELCH_WARNING", "1")
        .env("GIT_TERMINAL_PROMPT", "0")
        .env("LC_ALL", "C")
        .args([
            "filter-branch",
            "--force",
            "--index-filter",
            &filter_cmd,
            "--prune-empty",
            "--",
            "HEAD",
        ]);

    let out = tokio::time::timeout(Duration::from_secs(MAINT_TIMEOUT_SECS), cmd.output())
        .await
        .map_err(|_| AppError::Timeout(MAINT_TIMEOUT_SECS))??;

    if !out.status.success() {
        let stderr = String::from_utf8_lossy(&out.stderr).trim().to_string();
        return Err(AppError::Git {
            message: "Failed to purge path from history".to_string(),
            detail: Some(stderr),
        });
    }

    // Remove the backup ref created by filter-branch so GC can reclaim space.
    let _ = run_git(
        workdir,
        &["update-ref", "-d", "refs/original/refs/heads/main"],
    )
    .await;
    if let Ok(head_ref) = run_git(workdir, &["symbolic-ref", "--quiet", "HEAD"]).await {
        let r = String::from_utf8_lossy(&head_ref.stdout).trim().to_string();
        if !r.is_empty() {
            let orig = format!("refs/original/{r}");
            let _ = run_git(workdir, &["update-ref", "-d", &orig]).await;
        }
    }

    if add_to_gitignore {
        append_gitignore(workdir, &rel)?;
    }

    Ok(format!("Purged '{rel}' from commit history"))
}

fn summarize_count_objects(text: &str) -> String {
    let mut size_pack = "";
    let mut size_loose = "";
    for line in text.lines() {
        if let Some(v) = line.strip_prefix("size-pack:") {
            size_pack = v.trim();
        } else if let Some(v) = line.strip_prefix("size:") {
            size_loose = v.trim();
        }
    }
    match (size_pack.is_empty(), size_loose.is_empty()) {
        (false, false) => format!("pack {size_pack}, loose {size_loose}"),
        (false, true) => format!("pack {size_pack}"),
        (true, false) => format!("loose {size_loose}"),
        _ => "ok".to_string(),
    }
}

/// Runs `git gc --prune=now` while keeping reflog intact for Time Travel.
pub async fn optimize_repo(workdir: &Path) -> Result<OptimizeReport> {
    let before_out = run_git(workdir, &["count-objects", "-vH"]).await?;
    let before_summary = summarize_count_objects(&String::from_utf8_lossy(&before_out.stdout));

    run_git_raw(
        Some(workdir),
        &["gc", "--prune=now"],
        Duration::from_secs(MAINT_TIMEOUT_SECS),
        None,
    )
    .await?;

    let after_out = run_git(workdir, &["count-objects", "-vH"]).await?;
    let after_summary = summarize_count_objects(&String::from_utf8_lossy(&after_out.stdout));

    Ok(OptimizeReport {
        before_summary,
        after_summary,
    })
}

/// Scans all objects in repository history and returns the top `limit` largest blobs.
pub async fn find_large_files(workdir: &Path, limit: u32) -> Result<Vec<LargeFileEntry>> {
    let limit = limit.clamp(1, 100) as usize;
    let rev_out = run_git(workdir, &["rev-list", "--objects", "--all"]).await?;
    let rev_text = String::from_utf8_lossy(&rev_out.stdout);

    let mut path_by_oid: HashMap<String, String> = HashMap::new();
    let mut input_buf = String::new();
    for line in rev_text.lines() {
        let mut parts = line.splitn(2, ' ');
        let Some(oid) = parts.next() else {
            continue;
        };
        let Some(path) = parts.next() else {
            continue;
        };
        let path = path.trim();
        if path.is_empty() {
            continue;
        }
        if path_by_oid
            .insert(oid.to_string(), path.to_string())
            .is_none()
        {
            input_buf.push_str(oid);
            input_buf.push('\n');
        }
    }

    if input_buf.is_empty() {
        return Ok(Vec::new());
    }

    let mut cmd = tokio::process::Command::new("git");
    cmd.current_dir(workdir)
        .env("GIT_TERMINAL_PROMPT", "0")
        .env("LC_ALL", "C")
        .args([
            "cat-file",
            "--batch-check=%(objectname) %(objecttype) %(objectsize)",
        ])
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());

    let mut child = cmd.spawn()?;
    if let Some(mut stdin) = child.stdin.take() {
        use tokio::io::AsyncWriteExt;
        stdin.write_all(input_buf.as_bytes()).await?;
    }
    let out = tokio::time::timeout(Duration::from_secs(60), child.wait_with_output())
        .await
        .map_err(|_| AppError::Timeout(60))??;

    let mut entries = Vec::new();
    for line in String::from_utf8_lossy(&out.stdout).lines() {
        let mut parts = line.split_whitespace();
        let (Some(oid), Some(kind), Some(size_str)) = (parts.next(), parts.next(), parts.next())
        else {
            continue;
        };
        if kind != "blob" {
            continue;
        }
        let Ok(size_bytes) = size_str.parse::<u64>() else {
            continue;
        };
        if let Some(path) = path_by_oid.get(oid) {
            entries.push(LargeFileEntry {
                path: path.clone(),
                size_bytes,
                oid: oid.to_string(),
            });
        }
    }

    entries.sort_by_key(|a| std::cmp::Reverse(a.size_bytes));
    entries.truncate(limit);
    Ok(entries)
}

/// Returns a preview of untracked files/directories that `clean_untracked` would remove.
pub async fn clean_untracked_dry_run(workdir: &Path) -> Result<Vec<String>> {
    let out = run_git(workdir, &["clean", "-fdn"]).await?;
    let mut items = Vec::new();
    for line in String::from_utf8_lossy(&out.stdout).lines() {
        let t = line.trim();
        if let Some(p) = t.strip_prefix("Would remove ") {
            items.push(p.trim().to_string());
        } else if !t.is_empty() {
            items.push(t.to_string());
        }
    }
    Ok(items)
}

/// Removes all untracked files and directories (`git clean -fd`).
pub async fn clean_untracked(workdir: &Path) -> Result<String> {
    let out = run_git(workdir, &["clean", "-fd"]).await?;
    let msg = String::from_utf8_lossy(&out.stdout).trim().to_string();
    Ok(if msg.is_empty() {
        "Working tree is already clean".to_string()
    } else {
        msg
    })
}

/// Prunes stale remote-tracking branches on `origin`.
pub async fn prune_remote_branches(workdir: &Path) -> Result<String> {
    let out = run_git_raw(
        Some(workdir),
        &["remote", "prune", "origin"],
        Duration::from_secs(60),
        None,
    )
    .await?;
    let msg = String::from_utf8_lossy(&out.stdout).trim().to_string();
    Ok(if msg.is_empty() {
        "No stale remote branches found".to_string()
    } else {
        msg
    })
}
