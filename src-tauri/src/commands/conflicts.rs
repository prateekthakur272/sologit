//! Merge conflicts, and the rebase / merge / pick operations that raise them.

use super::dto::{AutoResolveReportDto, ConflictBlockDto, ConflictFileDto};
use super::error::{BridgeError, resolve_workdir};
use sologit_core::read::conflicts::{
    auto_resolve_conflicts as core_auto_resolve, load_conflict_file as core_load_conflict_file,
    load_conflicted_files as core_load_conflicted_files,
    resolve_conflict_block as core_resolve_conflict_block,
    resolve_conflict_file as core_resolve_conflict_file,
};
use sologit_core::write::rebase::{
    abort_cherry_pick as core_abort_cherry_pick, abort_merge as core_abort_merge,
    abort_rebase as core_abort_rebase, abort_revert as core_abort_revert,
    continue_rebase as core_continue_rebase, skip_rebase as core_skip_rebase,
    start_rebase as core_start_rebase,
};

#[tauri::command]
pub async fn load_conflicted_files(repo_path: String) -> Result<Vec<String>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_load_conflicted_files(&workdir)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn load_conflict_file(
    repo_path: String,
    path: String,
) -> Result<ConflictFileDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let cf = core_load_conflict_file(&workdir, &path).await?;
    Ok(ConflictFileDto {
        path: cf.path,
        content: cf.content,
        blocks: cf
            .blocks
            .into_iter()
            .map(|b| ConflictBlockDto {
                index: b.index,
                ours_label: b.ours_label,
                theirs_label: b.theirs_label,
                ours: b.ours,
                base: b.base,
                theirs: b.theirs,
                start_line: b.start_line,
                end_line: b.end_line,
            })
            .collect(),
    })
}

#[tauri::command]
pub async fn resolve_conflict_file(
    repo_path: String,
    path: String,
    strategy: String,
) -> Result<u32, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let (_resolved, remaining) = core_resolve_conflict_file(&workdir, &path, &strategy).await?;
    Ok(remaining)
}

#[tauri::command]
pub async fn resolve_conflict_block(
    repo_path: String,
    path: String,
    block_index: u32,
    choice: String,
) -> Result<u32, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_resolve_conflict_block(&workdir, &path, block_index, &choice)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn auto_resolve_conflicts(
    repo_path: String,
    strategy: String,
) -> Result<AutoResolveReportDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let report = core_auto_resolve(&workdir, &strategy).await?;
    Ok(AutoResolveReportDto {
        resolved_files: report.resolved_files,
        remaining_files: report.remaining_files,
        blocks_resolved: report.blocks_resolved,
    })
}

#[tauri::command]
pub async fn start_rebase(repo_path: String, target_ref: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_start_rebase(&workdir, &target_ref)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn continue_rebase(repo_path: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_continue_rebase(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub async fn abort_rebase(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_abort_rebase(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub async fn skip_rebase(repo_path: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_skip_rebase(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub async fn abort_merge(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_abort_merge(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub async fn abort_cherry_pick(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_abort_cherry_pick(&workdir).await.map_err(Into::into)
}

#[tauri::command]
pub async fn abort_revert(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_abort_revert(&workdir).await.map_err(Into::into)
}
