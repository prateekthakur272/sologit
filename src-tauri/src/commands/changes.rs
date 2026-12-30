//! Working tree and index: status, diffs, staging, commits.

use super::dto::{CommitResultDto, DiffResultDto, StatusEntryDto, map_diff, status_code};
use super::error::{BridgeError, resolve_workdir};
use sologit_core::read::diff::load_file_diff as core_file_diff;
use sologit_core::read::status::load_status as core_load_status;
use sologit_core::write::hunk::apply_hunk_patch as core_apply_hunk;
use sologit_core::write::index::{
    commit_changes as core_commit, discard_all as core_discard_all,
    discard_file as core_discard_file, stage_all as core_stage_all, stage_file as core_stage_file,
    stage_files as core_stage_files, undo_last_commit as core_undo_last_commit,
    unstage_all as core_unstage_all, unstage_file as core_unstage_file,
    unstage_files as core_unstage_files,
};

#[tauri::command]
pub async fn load_status(repo_path: String) -> Result<Vec<StatusEntryDto>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let entries = core_load_status(&workdir).await?;
    Ok(entries
        .into_iter()
        .map(|e| {
            let is_staged = e.is_staged();
            let is_unstaged = e.is_unstaged();
            StatusEntryDto {
                path: e.path,
                old_path: e.old_path,
                staged_status: e.staged_status.as_ref().map(status_code),
                unstaged_status: e.unstaged_status.as_ref().map(status_code),
                is_staged,
                is_unstaged,
                non_utf8_path: e.non_utf8_path,
            }
        })
        .collect())
}

#[tauri::command]
pub async fn load_diff(
    repo_path: String,
    path: String,
    staged: bool,
) -> Result<DiffResultDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let d = core_file_diff(&workdir, &path, staged).await?;
    Ok(map_diff(d))
}

#[tauri::command]
pub async fn stage_file(repo_path: String, path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_stage_file(&workdir, &path).await.map_err(Into::into)
}

#[tauri::command]
pub async fn unstage_file(repo_path: String, path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_unstage_file(&workdir, &path).await.map_err(Into::into)
}

#[tauri::command]
pub async fn stage_all(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_stage_all(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub async fn unstage_all(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_unstage_all(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub async fn commit_changes(
    repo_path: String,
    subject: String,
    body: String,
    amend: bool,
) -> Result<CommitResultDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let res = core_commit(&workdir, &subject, &body, amend).await?;
    Ok(CommitResultDto {
        commit_id: res.commit_id,
        short_id: res.short_id,
        summary: res.summary,
    })
}

#[tauri::command]
pub async fn discard_file(
    repo_path: String,
    path: String,
    is_untracked: bool,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_discard_file(&workdir, &path, is_untracked)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn stage_files(repo_path: String, paths: Vec<String>) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_stage_files(&workdir, &paths).await.map_err(Into::into)
}

#[tauri::command]
pub async fn unstage_files(repo_path: String, paths: Vec<String>) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_unstage_files(&workdir, &paths)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn undo_last_commit(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_undo_last_commit(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub async fn discard_all(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_discard_all(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub async fn apply_hunk_patch(
    repo_path: String,
    patch: String,
    cached: bool,
    reverse: bool,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_apply_hunk(&workdir, &patch, cached, reverse)
        .await
        .map_err(Into::into)
}
