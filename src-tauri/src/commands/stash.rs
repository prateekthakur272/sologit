//! Stashes.

use super::dto::{DiffResultDto, StashEntryDto, map_diff};
use super::error::{BridgeError, resolve_workdir};
use sologit_core::write::stash::{
    apply_stash as core_apply_stash, drop_stash as core_drop_stash,
    list_stashes as core_list_stashes, load_stash_diff as core_load_stash_diff,
    pop_stash as core_pop_stash, push_stash as core_push_stash,
    stash_to_branch as core_stash_to_branch,
};

#[tauri::command]
pub async fn list_stashes(repo_path: String) -> Result<Vec<StashEntryDto>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let list = core_list_stashes(&workdir).await?;
    Ok(list
        .into_iter()
        .map(|s| StashEntryDto {
            index: s.index,
            reference: s.reference,
            commit_id: s.commit_id,
            message: s.message,
            timestamp_secs: s.timestamp_secs,
            relative_time: s.relative_time,
        })
        .collect())
}

#[tauri::command]
pub async fn push_stash(
    repo_path: String,
    message: Option<String>,
    include_untracked: bool,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_push_stash(&workdir, message.as_deref(), include_untracked)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn apply_stash(repo_path: String, reference: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_apply_stash(&workdir, &reference)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn pop_stash(repo_path: String, reference: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_pop_stash(&workdir, &reference)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn drop_stash(repo_path: String, reference: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_drop_stash(&workdir, &reference)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn load_stash_diff(
    repo_path: String,
    reference: String,
) -> Result<DiffResultDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let d = core_load_stash_diff(&workdir, &reference).await?;
    Ok(map_diff(d))
}

#[tauri::command]
pub async fn stash_to_branch(
    repo_path: String,
    branch_name: String,
    reference: String,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_stash_to_branch(&workdir, &branch_name, &reference)
        .await
        .map_err(Into::into)
}
