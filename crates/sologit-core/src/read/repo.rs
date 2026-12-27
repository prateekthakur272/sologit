use std::path::Path;

use gix::Repository;

use crate::error::{AppError, Result};
use crate::model::{RepoInfo, RepoSnapshot};
use crate::read::refs::{read_branches, read_refs, read_tags, read_worktrees};

/// Opens a repository using `gix` with safe trust defaults (respects `safe.directory`,
/// never executes local hooks, filter drivers, or custom `core.sshCommand`).
pub fn open_gix_repo(path: &Path) -> Result<Repository> {
    gix::discover(path).map_err(|e| AppError::NotARepository(format!("{}: {e}", path.display())))
}

/// Inspects basic repository metadata (`RepoInfo`) via `gix`.
pub fn read_repo_info(repo: &Repository) -> Result<RepoInfo> {
    let git_dir = repo.path().to_path_buf();
    let workdir = repo
        .workdir()
        .map(|w| w.to_path_buf())
        .unwrap_or_else(|| git_dir.clone());
    let name = workdir
        .file_name()
        .map(|s| s.to_string_lossy().to_string())
        .unwrap_or_else(|| workdir.display().to_string());

    let head = repo.head().map_err(|e| AppError::Git {
        message: format!("Failed to read HEAD: {e}"),
        detail: None,
    })?;

    let is_detached = head.is_detached();
    let is_empty = head.is_unborn();
    let head_commit = head.id().map(|id| id.to_hex().to_string());
    let head_name = if is_empty {
        head.referent_name()
            .map(|n| n.shorten().to_string())
            .unwrap_or_else(|| "HEAD (unborn)".to_string())
    } else if is_detached {
        head_commit
            .as_deref()
            .map(|id| format!("DETACHED {}", &id[..id.len().min(7)]))
            .unwrap_or_else(|| "DETACHED HEAD".to_string())
    } else {
        head.referent_name()
            .map(|n| n.shorten().to_string())
            .unwrap_or_else(|| "HEAD".to_string())
    };

    let is_worktree = repo.common_dir() != repo.path();

    Ok(RepoInfo {
        path: git_dir.to_string_lossy().to_string(),
        workdir: workdir.to_string_lossy().to_string(),
        name,
        head_name,
        head_commit,
        is_detached,
        is_empty,
        is_worktree,
        is_bare: repo.is_bare(),
    })
}

/// Builds a complete `RepoSnapshot` for UI initialization/refresh.
pub fn read_repo_snapshot(
    path: &Path,
    staged_count: u32,
    unstaged_count: u32,
    ahead: u32,
    behind: u32,
) -> Result<RepoSnapshot> {
    let repo = open_gix_repo(path)?;
    let info = read_repo_info(&repo)?;
    let branches = read_branches(&repo, &info)?;
    let tags = read_tags(&repo)?;
    let worktrees = read_worktrees(&repo)?;
    let refs = read_refs(&repo)?;

    Ok(RepoSnapshot {
        info,
        branches,
        tags,
        worktrees,
        refs,
        staged_count,
        unstaged_count,
        ahead,
        behind,
    })
}
