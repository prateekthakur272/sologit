//! Branches, merges, tags and linked worktrees.

use super::error::{BridgeError, resolve_workdir};
use sologit_core::write::branch::{
    create_branch as core_create_branch, create_worktree as core_create_worktree,
    delete_branch as core_delete_branch, merge_branch as core_merge_branch,
    merge_squash as core_merge_squash, remove_worktree as core_remove_worktree,
    rename_branch as core_rename_branch, switch_branch as core_switch_branch,
};
use sologit_core::write::tag::{
    create_tag as core_create_tag, delete_tag as core_delete_tag, push_tag as core_push_tag,
};

#[tauri::command]
pub async fn create_branch(
    repo_path: String,
    name: String,
    start_point: Option<String>,
    checkout: bool,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_create_branch(&workdir, &name, start_point.as_deref(), checkout)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn switch_branch(repo_path: String, name: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_switch_branch(&workdir, &name)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn delete_branch(
    repo_path: String,
    name: String,
    force: bool,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_delete_branch(&workdir, &name, force)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn merge_branch(repo_path: String, name: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_merge_branch(&workdir, &name).await.map_err(Into::into)
}

#[tauri::command]
pub async fn create_worktree(
    repo_path: String,
    target_path: String,
    branch: String,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_create_worktree(&workdir, &target_path, &branch)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn remove_worktree(
    repo_path: String,
    target_path: String,
    force: bool,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_remove_worktree(&workdir, &target_path, force)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn rename_branch(
    repo_path: String,
    old_name: String,
    new_name: String,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_rename_branch(&workdir, &old_name, &new_name)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn merge_squash(repo_path: String, name: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_merge_squash(&workdir, &name).await.map_err(Into::into)
}

#[tauri::command]
pub async fn create_tag(
    repo_path: String,
    name: String,
    target: Option<String>,
    message: Option<String>,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_create_tag(&workdir, &name, target.as_deref(), message.as_deref())
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn delete_tag(repo_path: String, name: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_delete_tag(&workdir, &name).await.map_err(Into::into)
}

#[tauri::command]
pub async fn push_tag(repo_path: String, name: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_push_tag(&workdir, &name).await.map_err(Into::into)
}
