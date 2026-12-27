use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};

use sologit_core::AppError;
use sologit_core::cli::check_git_version;
use sologit_core::model as core;
use sologit_core::read::blame::load_file_blame as core_load_blame;
use sologit_core::read::conflicts::{
    auto_resolve_conflicts as core_auto_resolve, load_conflict_file as core_load_conflict_file,
    load_conflicted_files as core_load_conflicted_files,
    resolve_conflict_block as core_resolve_conflict_block,
    resolve_conflict_file as core_resolve_conflict_file,
};
use sologit_core::read::diff::{
    load_commit_diff as core_commit_diff, load_commit_file_diff as core_commit_file_diff,
    load_commit_files as core_commit_files, load_file_diff as core_file_diff,
};
use sologit_core::read::graph::load_commit_graph as core_load_graph;
use sologit_core::read::reflog::{
    load_reflog as core_load_reflog, time_travel_to as core_time_travel_to,
};
use sologit_core::read::repo::{open_gix_repo, read_repo_snapshot};
use sologit_core::read::signatures::load_commit_signature as core_load_signature;
use sologit_core::read::status::{
    load_status as core_load_status, load_status_with_ab as core_load_status_with_ab,
};
use sologit_core::watch::watch_repository;
use sologit_core::write::branch::{
    create_branch as core_create_branch, create_worktree as core_create_worktree,
    delete_branch as core_delete_branch, merge_branch as core_merge_branch,
    merge_squash as core_merge_squash, remove_worktree as core_remove_worktree,
    rename_branch as core_rename_branch, switch_branch as core_switch_branch,
};
use sologit_core::write::hunk::apply_hunk_patch as core_apply_hunk;
use sologit_core::write::identity::{
    apply_repo_identity as core_apply_identity, read_repo_identity as core_read_identity,
};
use sologit_core::write::index::{
    cherry_pick_commit as core_cherry_pick, commit_changes as core_commit,
    discard_all as core_discard_all, discard_file as core_discard_file,
    reset_to_commit as core_reset_to_commit, revert_commit as core_revert_commit,
    stage_all as core_stage_all, stage_file as core_stage_file, stage_files as core_stage_files,
    undo_last_commit as core_undo_last_commit, unstage_all as core_unstage_all,
    unstage_file as core_unstage_file, unstage_files as core_unstage_files,
};
use sologit_core::write::maintenance::{
    clean_untracked as core_clean_untracked,
    clean_untracked_dry_run as core_clean_untracked_dry_run,
    find_large_files as core_find_large_files, optimize_repo as core_optimize_repo,
    prune_remote_branches as core_prune_remote_branches,
    purge_path_from_history as core_purge_path_from_history,
    untrack_and_ignore as core_untrack_and_ignore,
};
use sologit_core::write::rebase::{
    abort_cherry_pick as core_abort_cherry_pick, abort_merge as core_abort_merge,
    abort_rebase as core_abort_rebase, abort_revert as core_abort_revert,
    continue_rebase as core_continue_rebase, skip_rebase as core_skip_rebase,
    start_rebase as core_start_rebase,
};
use sologit_core::write::remote::{
    clone_repo as core_clone_repo, fetch_remote as core_fetch, init_repo as core_init_repo,
    pull_remote as core_pull, push_force_with_lease as core_push_force_with_lease,
    push_remote as core_push,
};
use sologit_core::write::stash::{
    apply_stash as core_apply_stash, drop_stash as core_drop_stash,
    list_stashes as core_list_stashes, load_stash_diff as core_load_stash_diff,
    pop_stash as core_pop_stash, push_stash as core_push_stash,
    stash_to_branch as core_stash_to_branch,
};
use sologit_core::write::tag::{
    create_tag as core_create_tag, delete_tag as core_delete_tag, push_tag as core_push_tag,
};

use crate::frb_generated::StreamSink;

#[flutter_rust_bridge::frb(init)]
pub fn init_app() {
    flutter_rust_bridge::setup_default_user_utils();
}

/// FRB-friendly structured error surfaced to Dart.
#[derive(Debug, Clone)]
pub struct BridgeError {
    pub kind: String,
    pub message: String,
    pub detail: Option<String>,
}

impl From<AppError> for BridgeError {
    fn from(e: AppError) -> Self {
        Self {
            kind: e.kind().to_string(),
            message: e.to_string(),
            detail: e.detail(),
        }
    }
}

#[derive(Debug, Clone)]
pub struct RepoInfoDto {
    pub path: String,
    pub workdir: String,
    pub name: String,
    pub head_name: String,
    pub head_commit: Option<String>,
    pub is_detached: bool,
    pub is_empty: bool,
    pub is_worktree: bool,
    pub is_bare: bool,
}

#[derive(Debug, Clone)]
pub struct BranchInfoDto {
    pub name: String,
    pub full_name: String,
    pub target_id: String,
    pub is_remote: bool,
    pub is_current: bool,
}

#[derive(Debug, Clone)]
pub struct TagInfoDto {
    pub name: String,
    pub target_id: String,
}

#[derive(Debug, Clone)]
pub struct WorktreeInfoDto {
    pub path: String,
    pub branch: Option<String>,
    pub head_id: Option<String>,
    pub is_main: bool,
    pub is_bare: bool,
    pub is_detached: bool,
}

#[derive(Debug, Clone)]
pub struct RefInfoDto {
    pub full_name: String,
    pub short_name: String,
    pub target_id: String,
    pub kind: String,
}

#[derive(Debug, Clone)]
pub struct RepoSnapshotDto {
    pub info: RepoInfoDto,
    pub branches: Vec<BranchInfoDto>,
    pub tags: Vec<TagInfoDto>,
    pub worktrees: Vec<WorktreeInfoDto>,
    pub refs: Vec<RefInfoDto>,
    pub staged_count: u32,
    pub unstaged_count: u32,
    pub ahead: u32,
    pub behind: u32,
}

#[derive(Debug, Clone)]
pub struct CommitFileEntryDto {
    pub path: String,
    pub status: String,
}

#[derive(Debug, Clone)]
pub struct StatusEntryDto {
    pub path: String,
    pub old_path: Option<String>,
    pub staged_status: Option<String>,
    pub unstaged_status: Option<String>,
    pub is_staged: bool,
    pub is_unstaged: bool,
    pub non_utf8_path: bool,
}

#[derive(Debug, Clone)]
pub struct CommitSummaryDto {
    pub id: String,
    pub short_id: String,
    pub subject: String,
    pub body: String,
    pub author_name: String,
    pub author_email: String,
    pub timestamp_secs: i64,
    pub relative_time: String,
    pub parent_ids: Vec<String>,
    pub refs: Vec<String>,
}

#[derive(Debug, Clone)]
pub struct GraphEdgeDto {
    pub from_lane: u32,
    pub to_lane: u32,
    pub color_index: u32,
    pub is_pass_through: bool,
    pub is_outgoing: bool,
    pub is_incoming: bool,
}

#[derive(Debug, Clone)]
pub struct GraphRowDto {
    pub commit: CommitSummaryDto,
    pub lane: u32,
    pub color_index: u32,
    pub active_lanes: u32,
    pub edges: Vec<GraphEdgeDto>,
}

#[derive(Debug, Clone)]
pub struct CommitGraphPageDto {
    pub rows: Vec<GraphRowDto>,
    pub max_lanes: u32,
    pub has_more: bool,
}

#[derive(Debug, Clone)]
pub struct DiffLineDto {
    pub kind: String,
    pub content: String,
    pub old_line: Option<u32>,
    pub new_line: Option<u32>,
}

#[derive(Debug, Clone)]
pub struct DiffHunkDto {
    pub header: String,
    pub old_start: u32,
    pub old_count: u32,
    pub new_start: u32,
    pub new_count: u32,
    pub lines: Vec<DiffLineDto>,
}

#[derive(Debug, Clone)]
pub struct DiffResultDto {
    pub path: String,
    pub old_path: Option<String>,
    pub hunks: Vec<DiffHunkDto>,
    pub is_binary: bool,
    pub is_too_large: bool,
    pub additions: u32,
    pub deletions: u32,
}

#[derive(Debug, Clone)]
pub struct CommitResultDto {
    pub commit_id: String,
    pub short_id: String,
    pub summary: String,
}

#[derive(Debug, Clone)]
pub struct StashEntryDto {
    pub index: u32,
    pub reference: String,
    pub commit_id: String,
    pub message: String,
    pub timestamp_secs: i64,
    pub relative_time: String,
}

#[derive(Debug, Clone)]
pub struct ConflictBlockDto {
    pub index: u32,
    pub ours_label: String,
    pub theirs_label: String,
    pub ours: String,
    pub base: Option<String>,
    pub theirs: String,
    pub start_line: u32,
    pub end_line: u32,
}

#[derive(Debug, Clone)]
pub struct ConflictFileDto {
    pub path: String,
    pub blocks: Vec<ConflictBlockDto>,
    pub content: String,
}

#[derive(Debug, Clone)]
pub struct AutoResolveReportDto {
    pub resolved_files: Vec<String>,
    pub remaining_files: Vec<String>,
    pub blocks_resolved: u32,
}

#[derive(Debug, Clone)]
pub struct BlameLineDto {
    pub line_number: u32,
    pub commit_id: String,
    pub short_id: String,
    pub author: String,
    pub summary: String,
    pub timestamp_secs: i64,
    pub content: String,
}

#[derive(Debug, Clone)]
pub struct SignatureInfoDto {
    pub status: String,
    pub signer: String,
    pub key_id: String,
}

#[derive(Debug, Clone)]
pub struct ReflogEntryDto {
    pub commit_id: String,
    pub short_id: String,
    pub selector: String,
    pub action: String,
    pub timestamp_secs: i64,
    pub relative_time: String,
}

#[derive(Debug, Clone)]
pub struct RepoIdentityDto {
    pub name: String,
    pub email: String,
    pub ssh_command: String,
}

#[derive(Debug, Clone)]
pub struct LargeFileEntryDto {
    pub path: String,
    pub size_bytes: u64,
    pub oid: String,
}

#[derive(Debug, Clone)]
pub struct OptimizeReportDto {
    pub before_summary: String,
    pub after_summary: String,
}

#[derive(Debug, Clone)]
pub struct WatchEventDto {
    pub repo_path: String,
    pub reason: String,
    pub timestamp_ms: i64,
}

fn status_code(k: &core::FileStatusKind) -> String {
    match k {
        core::FileStatusKind::Modified => "M",
        core::FileStatusKind::Added => "A",
        core::FileStatusKind::Deleted => "D",
        core::FileStatusKind::Renamed => "R",
        core::FileStatusKind::Copied => "C",
        core::FileStatusKind::Untracked => "?",
        core::FileStatusKind::Conflicted => "U",
        core::FileStatusKind::TypeChanged => "T",
    }
    .to_string()
}

fn map_diff(d: core::DiffResult) -> DiffResultDto {
    DiffResultDto {
        path: d.path,
        old_path: d.old_path,
        is_binary: d.is_binary,
        is_too_large: d.is_too_large,
        additions: d.additions,
        deletions: d.deletions,
        hunks: d
            .hunks
            .into_iter()
            .map(|h| DiffHunkDto {
                header: h.header,
                old_start: h.old_start,
                old_count: h.old_count,
                new_start: h.new_start,
                new_count: h.new_count,
                lines: h
                    .lines
                    .into_iter()
                    .map(|l| DiffLineDto {
                        kind: match l.kind {
                            core::DiffLineKind::Context => "context",
                            core::DiffLineKind::Added => "added",
                            core::DiffLineKind::Deleted => "deleted",
                            core::DiffLineKind::Header => "header",
                        }
                        .to_string(),
                        content: l.content,
                        old_line: l.old_line,
                        new_line: l.new_line,
                    })
                    .collect(),
            })
            .collect(),
    }
}

fn resolve_workdir(path: &str) -> Result<PathBuf, BridgeError> {
    let repo = open_gix_repo(&PathBuf::from(path))?;
    Ok(repo
        .workdir()
        .map(|w| w.to_path_buf())
        .unwrap_or_else(|| repo.path().to_path_buf()))
}

fn watchers() -> &'static Mutex<HashMap<u64, Arc<AtomicBool>>> {
    static MAP: OnceLock<Mutex<HashMap<u64, Arc<AtomicBool>>>> = OnceLock::new();
    MAP.get_or_init(|| Mutex::new(HashMap::new()))
}

pub async fn check_git_available() -> Result<String, BridgeError> {
    check_git_version().await.map_err(Into::into)
}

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

pub async fn load_diff(
    repo_path: String,
    path: String,
    staged: bool,
) -> Result<DiffResultDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let d = core_file_diff(&workdir, &path, staged).await?;
    Ok(map_diff(d))
}

pub async fn load_commit_diff(
    repo_path: String,
    commit_id: String,
) -> Result<DiffResultDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let d = core_commit_diff(&workdir, &commit_id).await?;
    Ok(map_diff(d))
}

pub async fn stage_file(repo_path: String, path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_stage_file(&workdir, &path).await.map_err(Into::into)
}

pub async fn unstage_file(repo_path: String, path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_unstage_file(&workdir, &path).await.map_err(Into::into)
}

pub async fn stage_all(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_stage_all(&workdir).await.map_err(Into::into)
}

pub async fn unstage_all(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_unstage_all(&workdir).await.map_err(Into::into)
}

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

pub fn watch_repo(
    repo_path: String,
    watch_id: u64,
    sink: StreamSink<WatchEventDto>,
) -> Result<(), BridgeError> {
    let repo = open_gix_repo(&PathBuf::from(&repo_path))?;
    let git_dir = repo.path().to_path_buf();
    let workdir = repo
        .workdir()
        .map(|w| w.to_path_buf())
        .unwrap_or_else(|| git_dir.clone());

    let cancel = Arc::new(AtomicBool::new(false));
    if let Ok(mut map) = watchers().lock()
        && let Some(prev) = map.insert(watch_id, Arc::clone(&cancel))
    {
        prev.store(true, Ordering::Relaxed);
    }

    let res = watch_repository(workdir, git_dir, Arc::clone(&cancel), move |ev| {
        let _ = sink.add(WatchEventDto {
            repo_path: ev.repo_path,
            reason: ev.reason,
            timestamp_ms: ev.timestamp_ms,
        });
    });

    if let Ok(mut map) = watchers().lock() {
        map.remove(&watch_id);
    }

    res.map_err(Into::into)
}

pub fn stop_watch(watch_id: u64) {
    if let Ok(mut map) = watchers().lock()
        && let Some(flag) = map.remove(&watch_id)
    {
        flag.store(true, Ordering::Relaxed);
    }
}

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

pub async fn switch_branch(repo_path: String, name: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_switch_branch(&workdir, &name).await.map_err(Into::into)
}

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

pub async fn apply_stash(repo_path: String, reference: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_apply_stash(&workdir, &reference)
        .await
        .map_err(Into::into)
}

pub async fn pop_stash(repo_path: String, reference: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_pop_stash(&workdir, &reference)
        .await
        .map_err(Into::into)
}

pub async fn drop_stash(repo_path: String, reference: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_drop_stash(&workdir, &reference)
        .await
        .map_err(Into::into)
}

pub async fn fetch_remote(
    repo_path: String,
    remote: Option<String>,
) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_fetch(&workdir, remote.as_deref())
        .await
        .map_err(Into::into)
}

pub async fn pull_remote(repo_path: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_pull(&workdir).await.map_err(Into::into)
}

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

pub async fn stage_files(repo_path: String, paths: Vec<String>) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_stage_files(&workdir, &paths)
        .await
        .map_err(Into::into)
}

pub async fn unstage_files(repo_path: String, paths: Vec<String>) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_unstage_files(&workdir, &paths)
        .await
        .map_err(Into::into)
}

pub async fn undo_last_commit(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_undo_last_commit(&workdir).await.map_err(Into::into)
}

pub async fn load_stash_diff(
    repo_path: String,
    reference: String,
) -> Result<DiffResultDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let d = core_load_stash_diff(&workdir, &reference).await?;
    Ok(map_diff(d))
}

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

pub async fn load_commit_file_diff(
    repo_path: String,
    commit_id: String,
    path: String,
) -> Result<DiffResultDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let d = core_commit_file_diff(&workdir, &commit_id, &path).await?;
    Ok(map_diff(d))
}

pub async fn discard_all(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_discard_all(&workdir).await.map_err(Into::into)
}

pub async fn init_repo(path: String) -> Result<(), BridgeError> {
    core_init_repo(&PathBuf::from(path))
        .await
        .map_err(Into::into)
}

pub async fn clone_repo(url: String, destination: String) -> Result<(), BridgeError> {
    core_clone_repo(&url, &PathBuf::from(destination))
        .await
        .map_err(Into::into)
}

pub async fn merge_branch(repo_path: String, name: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_merge_branch(&workdir, &name).await.map_err(Into::into)
}

pub async fn cherry_pick_commit(repo_path: String, commit_id: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_cherry_pick(&workdir, &commit_id)
        .await
        .map_err(Into::into)
}

pub async fn revert_commit(repo_path: String, commit_id: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_revert_commit(&workdir, &commit_id)
        .await
        .map_err(Into::into)
}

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

pub async fn load_conflicted_files(repo_path: String) -> Result<Vec<String>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_load_conflicted_files(&workdir)
        .await
        .map_err(Into::into)
}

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

pub async fn resolve_conflict_file(
    repo_path: String,
    path: String,
    strategy: String,
) -> Result<u32, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let (_resolved, remaining) = core_resolve_conflict_file(&workdir, &path, &strategy).await?;
    Ok(remaining)
}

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

pub async fn start_rebase(repo_path: String, target_ref: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_start_rebase(&workdir, &target_ref)
        .await
        .map_err(Into::into)
}

pub async fn continue_rebase(repo_path: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_continue_rebase(&workdir).await.map_err(Into::into)
}

pub async fn abort_rebase(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_abort_rebase(&workdir).await.map_err(Into::into)
}

pub async fn skip_rebase(repo_path: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_skip_rebase(&workdir).await.map_err(Into::into)
}

pub async fn abort_merge(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_abort_merge(&workdir).await.map_err(Into::into)
}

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

pub async fn read_repo_identity(repo_path: String) -> Result<RepoIdentityDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let id = core_read_identity(&workdir).await?;
    Ok(RepoIdentityDto {
        name: id.name,
        email: id.email,
        ssh_command: id.ssh_command,
    })
}

pub async fn apply_repo_identity(
    repo_path: String,
    name: String,
    email: String,
    ssh_key_path: Option<String>,
) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_apply_identity(&workdir, &name, &email, ssh_key_path.as_deref())
        .await
        .map_err(Into::into)
}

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

pub async fn merge_squash(repo_path: String, name: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_merge_squash(&workdir, &name).await.map_err(Into::into)
}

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

pub async fn delete_tag(repo_path: String, name: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_delete_tag(&workdir, &name).await.map_err(Into::into)
}

pub async fn push_tag(repo_path: String, name: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_push_tag(&workdir, &name).await.map_err(Into::into)
}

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

pub async fn abort_cherry_pick(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_abort_cherry_pick(&workdir).await.map_err(Into::into)
}

pub async fn abort_revert(repo_path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_abort_revert(&workdir).await.map_err(Into::into)
}

pub async fn push_force_with_lease(
    repo_path: String,
    branch: Option<String>,
) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_push_force_with_lease(&workdir, branch.as_deref())
        .await
        .map_err(Into::into)
}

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

pub async fn untrack_and_ignore(repo_path: String, path: String) -> Result<(), BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_untrack_and_ignore(&workdir, &path)
        .await
        .map_err(Into::into)
}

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

pub async fn optimize_repo(repo_path: String) -> Result<OptimizeReportDto, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let r = core_optimize_repo(&workdir).await?;
    Ok(OptimizeReportDto {
        before_summary: r.before_summary,
        after_summary: r.after_summary,
    })
}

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

pub async fn clean_untracked_dry_run(repo_path: String) -> Result<Vec<String>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_clean_untracked_dry_run(&workdir)
        .await
        .map_err(Into::into)
}

pub async fn clean_untracked(repo_path: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_clean_untracked(&workdir).await.map_err(Into::into)
}

pub async fn prune_remote_branches(repo_path: String) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    core_prune_remote_branches(&workdir)
        .await
        .map_err(Into::into)
}
