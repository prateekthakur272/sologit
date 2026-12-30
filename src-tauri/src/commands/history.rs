//! Commit graph, commit inspection, blame, reflog and history edits.

use super::dto::{
    BlameLineDto, CommitFileEntryDto, CommitGraphPageDto, CommitSummaryDto, DiffResultDto,
    GraphEdgeDto, GraphRowDto, ReflogEntryDto, SignatureInfoDto, map_diff,
};
use super::error::{BridgeError, resolve_workdir};
use sologit_core::read::blame::load_file_blame as core_load_blame;
use sologit_core::read::diff::{
    load_commit_diff as core_commit_diff, load_commit_file_diff as core_commit_file_diff,
    load_commit_files as core_commit_files,
};
use sologit_core::read::graph::load_commit_graph as core_load_graph;
use sologit_core::read::reflog::{
    load_reflog as core_load_reflog, time_travel_to as core_time_travel_to,
};
use sologit_core::read::signatures::load_commit_signature as core_load_signature;
use sologit_core::write::index::{
    cherry_pick_commit as core_cherry_pick, reset_to_commit as core_reset_to_commit,
    revert_commit as core_revert_commit,
};
use std::path::PathBuf;

#[tauri::command]
pub async fn load_commit_graph(
    repo_path: String,
    max_count: u32,
    skip: u32,
) -> Result<CommitGraphPageDto, BridgeError> {
    let page = core_load_graph(&PathBuf::from(repo_path), max_count, skip)?;
    Ok(CommitGraphPageDto {
        max_lanes: page.max_lanes,
        has_more: page.has_more,
        rows: page
            .rows
            .into_iter()
            .map(|r| GraphRowDto {
                lane: r.lane,
                color_index: r.color_index,
                active_lanes: r.active_lanes,
                commit: CommitSummaryDto {
                    id: r.commit.id,
                    short_id: r.commit.short_id,
                    subject: r.commit.subject,
                    body: r.commit.body,
                    author_name: r.commit.author_name,
                    author_email: r.commit.author_email,
                    timestamp_secs: r.commit.timestamp_secs,
                    relative_time: r.commit.relative_time,
                    parent_ids: r.commit.parent_ids,
                    refs: r.commit.refs,
                },
                edges: r
                    .edges
                    .into_iter()
                    .map(|e| GraphEdgeDto {
                        from_lane: e.from_lane,
                        to_lane: e.to_lane,
                        color_index: e.color_index,
                        is_pass_through: e.is_pass_through,
                        is_outgoing: e.is_outgoing,
                        is_incoming: e.is_incoming,
                    })
                    .collect(),
            })
            .collect(),
    })
}

#[tauri::command]
pub async fn load_commit_diff(
    repo_path: String,
    commit_id: String,
) -> Result<DiffResultDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let d = core_commit_diff(&workdir, &commit_id).await?;
    Ok(map_diff(d))
}

#[tauri::command]
pub async fn load_commit_files(
    repo_path: String,
    commit_id: String,
) -> Result<Vec<CommitFileEntryDto>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let files = core_commit_files(&workdir, &commit_id).await?;
    Ok(files
        .into_iter()
        .map(|f| CommitFileEntryDto {
            path: f.path,
            status: f.status,
        })
        .collect())
}

#[tauri::command]
pub async fn load_commit_file_diff(
    repo_path: String,
    commit_id: String,
    path: String,
) -> Result<DiffResultDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let d = core_commit_file_diff(&workdir, &commit_id, &path).await?;
    Ok(map_diff(d))
}

#[tauri::command]
pub async fn cherry_pick_commit(repo_path: String, commit_id: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_cherry_pick(&workdir, &commit_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn revert_commit(repo_path: String, commit_id: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_revert_commit(&workdir, &commit_id)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn load_file_blame(
    repo_path: String,
    path: String,
) -> Result<Vec<BlameLineDto>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let lines = core_load_blame(&workdir, &path).await?;
    Ok(lines
        .into_iter()
        .map(|l| BlameLineDto {
            line_number: l.line_number,
            commit_id: l.commit_id,
            short_id: l.short_id,
            author: l.author,
            summary: l.summary,
            timestamp_secs: l.timestamp_secs,
            content: l.content,
        })
        .collect())
}

#[tauri::command]
pub async fn load_commit_signature(
    repo_path: String,
    commit_id: String,
) -> Result<SignatureInfoDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let s = core_load_signature(&workdir, &commit_id).await?;
    Ok(SignatureInfoDto {
        status: s.status,
        signer: s.signer,
        key_id: s.key_id,
    })
}

#[tauri::command]
pub async fn load_reflog(
    repo_path: String,
    max_count: u32,
) -> Result<Vec<ReflogEntryDto>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let list = core_load_reflog(&workdir, max_count).await?;
    Ok(list
        .into_iter()
        .map(|e| ReflogEntryDto {
            commit_id: e.commit_id,
            short_id: e.short_id,
            selector: e.selector,
            action: e.action,
            timestamp_secs: e.timestamp_secs,
            relative_time: e.relative_time,
        })
        .collect())
}

#[tauri::command]
pub async fn time_travel_to(
    repo_path: String,
    commit_id: String,
    mode: String,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_time_travel_to(&workdir, &commit_id, &mode)
        .await
        .map_err(Into::into)
}

#[tauri::command]
pub async fn reset_to_commit(
    repo_path: String,
    commit_id: String,
    mode: String,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_reset_to_commit(&workdir, &commit_id, &mode)
        .await
        .map_err(Into::into)
}
