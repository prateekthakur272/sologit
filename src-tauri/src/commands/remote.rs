//! Talking to remotes.

use super::error::{BridgeError, resolve_workdir};
use sologit_core::write::maintenance::prune_remote_branches as core_prune_remote_branches;
use sologit_core::write::remote::{
    fetch_remote as core_fetch, pull_remote as core_pull,
    push_force_with_lease as core_push_force_with_lease, push_remote as core_push,
};

#[tauri::command]
pub async fn fetch_remote(
    repo_path: String,
    remote: Option<String>,
) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_fetch(&workdir, remote.as_deref())
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn pull_remote(repo_path: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_pull(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub async fn push_remote(
    repo_path: String,
    set_upstream: bool,
    branch: Option<String>,
) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_push(&workdir, set_upstream, branch.as_deref())
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn push_force_with_lease(
    repo_path: String,
    branch: Option<String>,
) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_push_force_with_lease(&workdir, branch.as_deref())
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn prune_remote_branches(repo_path: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_prune_remote_branches(&workdir)
        .await
        .map_err(Into::into)
}
