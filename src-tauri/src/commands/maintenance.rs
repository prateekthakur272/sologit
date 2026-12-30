//! Cleanup and repository upkeep.

use super::dto::{LargeFileEntryDto, OptimizeReportDto};
use super::error::{BridgeError, resolve_workdir};
use sologit_core::write::maintenance::{
    clean_untracked as core_clean_untracked,
    clean_untracked_dry_run as core_clean_untracked_dry_run,
    find_large_files as core_find_large_files, optimize_repo as core_optimize_repo,
    purge_path_from_history as core_purge_path_from_history,
    untrack_and_ignore as core_untrack_and_ignore,
};

#[tauri::command]
pub async fn untrack_and_ignore(repo_path: String, path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_untrack_and_ignore(&workdir, &path)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn purge_path_from_history(
    repo_path: String,
    path: String,
    add_to_gitignore: bool,
) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_purge_path_from_history(&workdir, &path, add_to_gitignore)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn optimize_repo(repo_path: String) -> Result<OptimizeReportDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let r = core_optimize_repo(&workdir).await?;
    Ok(OptimizeReportDto {
        before_summary: r.before_summary,
        after_summary: r.after_summary,
    })
}

#[tauri::command]
pub async fn find_large_files(
    repo_path: String,
    limit: u32,
) -> Result<Vec<LargeFileEntryDto>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let list = core_find_large_files(&workdir, limit).await?;
    Ok(list
        .into_iter()
        .map(|e| LargeFileEntryDto {
            path: e.path,
            size_bytes: e.size_bytes,
            oid: e.oid,
        })
        .collect())
}

#[tauri::command]
pub async fn clean_untracked_dry_run(repo_path: String) -> Result<Vec<String>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_clean_untracked_dry_run(&workdir)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn clean_untracked(repo_path: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_clean_untracked(&workdir).await.map_err(Into::into)
}
