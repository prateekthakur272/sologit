use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct RepoInfo {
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

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct BranchInfo {
    pub name: String,
    pub full_name: String,
    pub target_id: String,
    pub is_remote: bool,
    pub is_current: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct TagInfo {
    pub name: String,
    pub target_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct WorktreeInfo {
    pub path: String,
    pub branch: Option<String>,
    pub head_id: Option<String>,
    pub is_main: bool,
    pub is_bare: bool,
    pub is_detached: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct RefInfo {
    pub full_name: String,
    pub short_name: String,
    pub target_id: String,
    pub kind: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum FileStatusKind {
    Modified,
    Added,
    Deleted,
    Renamed,
    Copied,
    Untracked,
    Conflicted,
    TypeChanged,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct StatusEntry {
    /// Lossy UTF-8 display path relative to repository root.
    pub path: String,
    /// Original path for renames/copies.
    pub old_path: Option<String>,
    /// Index (staged) status code if staged.
    pub staged_status: Option<FileStatusKind>,
    /// Worktree (unstaged) status code if modified/untracked.
    pub unstaged_status: Option<FileStatusKind>,
    /// True when the raw path bytes were not valid UTF-8.
    pub non_utf8_path: bool,
}

impl StatusEntry {
    pub fn is_staged(&self) -> bool {
        self.staged_status.is_some()
    }

    pub fn is_unstaged(&self) -> bool {
        self.unstaged_status.is_some()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct RepoSnapshot {
    pub info: RepoInfo,
    pub branches: Vec<BranchInfo>,
    pub tags: Vec<TagInfo>,
    pub worktrees: Vec<WorktreeInfo>,
    pub refs: Vec<RefInfo>,
    pub staged_count: u32,
    pub unstaged_count: u32,
    pub ahead: u32,
    pub behind: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CommitFileEntry {
    pub path: String,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CommitSummary {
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

/// An edge drawn between commit rows in the lane graph.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct GraphEdge {
    pub from_lane: u32,
    pub to_lane: u32,
    pub color_index: u32,
    /// True when this edge passes straight through the row from a previous commit.
    pub is_pass_through: bool,
    /// True when this edge connects downward from the current commit to a parent lane.
    pub is_outgoing: bool,
    /// True when this edge connects upward from a child lane into the current commit.
    pub is_incoming: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct GraphRow {
    pub commit: CommitSummary,
    pub lane: u32,
    pub color_index: u32,
    pub active_lanes: u32,
    pub edges: Vec<GraphEdge>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CommitGraphPage {
    pub rows: Vec<GraphRow>,
    pub max_lanes: u32,
    pub has_more: bool,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum DiffLineKind {
    Context,
    Added,
    Deleted,
    Header,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct DiffLine {
    pub kind: DiffLineKind,
    pub content: String,
    pub old_line: Option<u32>,
    pub new_line: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct DiffHunk {
    pub header: String,
    pub old_start: u32,
    pub old_count: u32,
    pub new_start: u32,
    pub new_count: u32,
    pub lines: Vec<DiffLine>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct DiffResult {
    pub path: String,
    pub old_path: Option<String>,
    pub hunks: Vec<DiffHunk>,
    pub is_binary: bool,
    pub is_too_large: bool,
    pub additions: u32,
    pub deletions: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct CommitResult {
    pub commit_id: String,
    pub short_id: String,
    pub summary: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct StashEntry {
    pub index: u32,
    pub reference: String,
    pub commit_id: String,
    pub message: String,
    pub timestamp_secs: i64,
    pub relative_time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ConflictBlock {
    pub index: u32,
    pub ours_label: String,
    pub theirs_label: String,
    pub ours: String,
    pub base: Option<String>,
    pub theirs: String,
    pub start_line: u32,
    pub end_line: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ConflictFile {
    pub path: String,
    pub blocks: Vec<ConflictBlock>,
    pub content: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct AutoResolveReport {
    pub resolved_files: Vec<String>,
    pub remaining_files: Vec<String>,
    pub blocks_resolved: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct BlameLine {
    pub line_number: u32,
    pub commit_id: String,
    pub short_id: String,
    pub author: String,
    pub summary: String,
    pub timestamp_secs: i64,
    pub content: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct SignatureInfo {
    pub status: String,
    pub signer: String,
    pub key_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ReflogEntry {
    pub commit_id: String,
    pub short_id: String,
    pub selector: String,
    pub action: String,
    pub timestamp_secs: i64,
    pub relative_time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct RepoIdentity {
    pub name: String,
    pub email: String,
    pub ssh_command: String,
    pub signing_key: String,
    pub gpg_format: String,
    pub gpg_sign: bool,
    pub is_local: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct WatchEvent {
    pub repo_path: String,
    pub reason: String,
    pub timestamp_ms: i64,
}
