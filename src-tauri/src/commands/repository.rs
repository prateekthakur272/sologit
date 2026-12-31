//! Opening, creating and configuring repositories.

use super::dto::{
    BranchInfoDto, RefInfoDto, RepoIdentityDto, RepoInfoDto, RepoSnapshotDto, RepoSummaryDto,
    TagInfoDto, WorktreeInfoDto,
};
use super::error::{BridgeError, resolve_workdir};
use sologit_core::cli::check_git_version;
use sologit_core::read::repo::read_repo_snapshot;
use sologit_core::read::status::load_status_with_ab as core_load_status_with_ab;
use sologit_core::write::identity::{
    apply_repo_identity as core_apply_identity, clear_repo_identity as core_clear_identity,
    key_file_exists, read_repo_identity as core_read_identity,
};
use sologit_core::write::remote::{clone_repo as core_clone_repo, init_repo as core_init_repo};
use std::path::PathBuf;

#[tauri::command]
pub async fn check_git_available() -> Result<String, BridgeError> {
    check_git_version().await.map_err(Into::into)
}

#[tauri::command]
pub async fn open_repo(path: String) -> Result<RepoSnapshotDto, BridgeError> {
    let p = PathBuf::from(&path);
    let workdir = resolve_workdir(&path)?;
    let (entries, ahead, behind) = core_load_status_with_ab(&workdir).await?;
    let staged_count = entries.iter().filter(|e| e.is_staged()).count() as u32;
    let unstaged_count = entries.iter().filter(|e| e.is_unstaged()).count() as u32;
    let snap = read_repo_snapshot(&p, staged_count, unstaged_count, ahead, behind)?;

    Ok(RepoSnapshotDto {
        info: RepoInfoDto {
            path: snap.info.path,
            workdir: snap.info.workdir,
            name: snap.info.name,
            head_name: snap.info.head_name,
            head_commit: snap.info.head_commit,
            is_detached: snap.info.is_detached,
            is_empty: snap.info.is_empty,
            is_worktree: snap.info.is_worktree,
            is_bare: snap.info.is_bare,
        },
        branches: snap
            .branches
            .into_iter()
            .map(|b| BranchInfoDto {
                name: b.name,
                full_name: b.full_name,
                target_id: b.target_id,
                is_remote: b.is_remote,
                is_current: b.is_current,
            })
            .collect(),
        tags: snap
            .tags
            .into_iter()
            .map(|t| TagInfoDto {
                name: t.name,
                target_id: t.target_id,
            })
            .collect(),
        worktrees: snap
            .worktrees
            .into_iter()
            .map(|w| WorktreeInfoDto {
                path: w.path,
                branch: w.branch,
                head_id: w.head_id,
                is_main: w.is_main,
                is_bare: w.is_bare,
                is_detached: w.is_detached,
            })
            .collect(),
        refs: snap
            .refs
            .into_iter()
            .map(|r| RefInfoDto {
                full_name: r.full_name,
                short_name: r.short_name,
                target_id: r.target_id,
                kind: r.kind,
            })
            .collect(),
        staged_count: snap.staged_count,
        unstaged_count: snap.unstaged_count,
        ahead: snap.ahead,
        behind: snap.behind,
    })
}

#[tauri::command]
pub async fn init_repo(path: String) -> Result<(), BridgeError> {
    core_init_repo(&PathBuf::from(path))
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn clone_repo(url: String, destination: String) -> Result<(), BridgeError> {
    core_clone_repo(&url, &PathBuf::from(destination))
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn read_repo_identity(repo_path: String) -> Result<RepoIdentityDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let id = core_read_identity(&workdir).await?;
    Ok(RepoIdentityDto {
        name: id.name,
        email: id.email,
        ssh_command: id.ssh_command,
        signing_key: id.signing_key,
        gpg_format: id.gpg_format,
        gpg_sign: id.gpg_sign,
        is_local: id.is_local,
    })
}

#[tauri::command]
pub async fn apply_repo_identity(
    repo_path: String,
    name: String,
    email: String,
    ssh_key_path: Option<String>,
    signing_key: Option<String>,
    signing_format: Option<String>,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_apply_identity(
        &workdir,
        &name,
        &email,
        ssh_key_path.as_deref(),
        signing_key.as_deref(),
        signing_format.as_deref(),
    )
    .await
    .map_err(Into::into)
}

#[tauri::command]
pub async fn clear_repo_identity(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_clear_identity(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub fn check_key_file(path: String) -> bool {
    key_file_exists(&path)
}

fn parse_branch_head(raw: &[u8]) -> String {
    for part in raw.split(|&b| b == 0) {
        if let Ok(s) = std::str::from_utf8(part)
            && let Some(rest) = s.strip_prefix("# branch.head ")
        {
            return rest.trim().to_string();
        }
    }
    String::new()
}

#[tauri::command]
pub async fn read_repos_summary(paths: Vec<String>) -> Vec<RepoSummaryDto> {
    let mut set = tokio::task::JoinSet::new();
    for path in paths {
        set.spawn(async move {
            let p = PathBuf::from(&path);
            if !p.exists() {
                return RepoSummaryDto {
                    path,
                    branch: String::new(),
                    staged: 0,
                    unstaged: 0,
                    ahead: 0,
                    behind: 0,
                    missing: true,
                };
            }
            let Ok(workdir) = resolve_workdir(&path) else {
                return RepoSummaryDto {
                    path,
                    branch: String::new(),
                    staged: 0,
                    unstaged: 0,
                    ahead: 0,
                    behind: 0,
                    missing: true,
                };
            };
            let Ok(out) = sologit_core::cli::run_git(
                &workdir,
                &["status", "--porcelain=v2", "-z", "--branch"],
            )
            .await
            else {
                return RepoSummaryDto {
                    path,
                    branch: String::new(),
                    staged: 0,
                    unstaged: 0,
                    ahead: 0,
                    behind: 0,
                    missing: true,
                };
            };
            let branch = parse_branch_head(&out.stdout);
            let (ahead, behind) = sologit_core::read::status::parse_ahead_behind(&out.stdout);
            let entries = sologit_core::read::status::parse_porcelain_v2_z(&out.stdout);
            let staged = entries.iter().filter(|e| e.staged_status.is_some()).count();
            let unstaged = entries
                .iter()
                .filter(|e| e.unstaged_status.is_some())
                .count();
            RepoSummaryDto {
                path,
                branch,
                staged,
                unstaged,
                ahead,
                behind,
                missing: false,
            }
        });
    }
    let mut out = Vec::new();
    while let Some(res) = set.join_next().await {
        if let Ok(item) = res {
            out.push(item);
        }
    }
    out
}
