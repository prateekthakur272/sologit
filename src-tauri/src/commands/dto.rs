//! Data sent to the frontend (camelCase mirrors of the core models).

use serde::Serialize;
use sologit_core::model as core;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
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

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BranchInfoDto {
    pub name: String,
    pub full_name: String,
    pub target_id: String,
    pub is_remote: bool,
    pub is_current: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TagInfoDto {
    pub name: String,
    pub target_id: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WorktreeInfoDto {
    pub path: String,
    pub branch: Option<String>,
    pub head_id: Option<String>,
    pub is_main: bool,
    pub is_bare: bool,
    pub is_detached: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RefInfoDto {
    pub full_name: String,
    pub short_name: String,
    pub target_id: String,
    pub kind: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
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

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommitFileEntryDto {
    pub path: String,
    pub status: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StatusEntryDto {
    pub path: String,
    pub old_path: Option<String>,
    pub staged_status: Option<String>,
    pub unstaged_status: Option<String>,
    pub is_staged: bool,
    pub is_unstaged: bool,
    pub non_utf8_path: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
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

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GraphEdgeDto {
    pub from_lane: u32,
    pub to_lane: u32,
    pub color_index: u32,
    pub is_pass_through: bool,
    pub is_outgoing: bool,
    pub is_incoming: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GraphRowDto {
    pub commit: CommitSummaryDto,
    pub lane: u32,
    pub color_index: u32,
    pub active_lanes: u32,
    pub edges: Vec<GraphEdgeDto>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommitGraphPageDto {
    pub rows: Vec<GraphRowDto>,
    pub max_lanes: u32,
    pub has_more: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiffLineDto {
    pub kind: String,
    pub content: String,
    pub old_line: Option<u32>,
    pub new_line: Option<u32>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiffHunkDto {
    pub header: String,
    pub old_start: u32,
    pub old_count: u32,
    pub new_start: u32,
    pub new_count: u32,
    pub lines: Vec<DiffLineDto>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiffResultDto {
    pub path: String,
    pub old_path: Option<String>,
    pub hunks: Vec<DiffHunkDto>,
    pub is_binary: bool,
    pub is_too_large: bool,
    pub additions: u32,
    pub deletions: u32,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommitResultDto {
    pub commit_id: String,
    pub short_id: String,
    pub summary: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StashEntryDto {
    pub index: u32,
    pub reference: String,
    pub commit_id: String,
    pub message: String,
    pub timestamp_secs: i64,
    pub relative_time: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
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

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConflictFileDto {
    pub path: String,
    pub blocks: Vec<ConflictBlockDto>,
    pub content: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AutoResolveReportDto {
    pub resolved_files: Vec<String>,
    pub remaining_files: Vec<String>,
    pub blocks_resolved: u32,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BlameLineDto {
    pub line_number: u32,
    pub commit_id: String,
    pub short_id: String,
    pub author: String,
    pub summary: String,
    pub timestamp_secs: i64,
    pub content: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SignatureInfoDto {
    pub status: String,
    pub signer: String,
    pub key_id: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReflogEntryDto {
    pub commit_id: String,
    pub short_id: String,
    pub selector: String,
    pub action: String,
    pub timestamp_secs: i64,
    pub relative_time: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RepoIdentityDto {
    pub name: String,
    pub email: String,
    pub ssh_command: String,
    pub signing_key: String,
    pub gpg_format: String,
    pub gpg_sign: bool,
    pub is_local: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RepoSummaryDto {
    pub path: String,
    pub branch: String,
    pub staged: usize,
    pub unstaged: usize,
    pub ahead: u32,
    pub behind: u32,
    pub missing: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LargeFileEntryDto {
    pub path: String,
    pub size_bytes: u64,
    pub oid: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OptimizeReportDto {
    pub before_summary: String,
    pub after_summary: String,
}

pub(super) fn status_code(k: &core::FileStatusKind) -> String {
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

pub(super) fn map_diff(d: core::DiffResult) -> DiffResultDto {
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
