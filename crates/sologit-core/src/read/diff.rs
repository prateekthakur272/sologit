use std::path::Path;

use crate::cli::{run_git, run_git_allow_exit_1};
use crate::error::Result;
use crate::model::{CommitFileEntry, DiffHunk, DiffLine, DiffLineKind, DiffResult};

const MAX_DIFF_BYTES: usize = 1_000_000;
const MAX_DIFF_LINES: usize = 5_000;

/// Parses a `@@ -old_start,old_count +new_start,new_count @@` hunk header.
fn parse_hunk_header(line: &str) -> Option<(u32, u32, u32, u32)> {
    let inner = line.strip_prefix("@@ -")?;
    let (ranges, _) = inner.split_once(" @@")?;
    let (old_part, new_part) = ranges.split_once(" +")?;
    let parse_pair = |s: &str| -> Option<(u32, u32)> {
        if let Some((a, b)) = s.split_once(',') {
            Some((a.parse().ok()?, b.parse().ok()?))
        } else {
            Some((s.parse().ok()?, 1))
        }
    };
    let (os, oc) = parse_pair(old_part)?;
    let (ns, nc) = parse_pair(new_part)?;
    Some((os, oc, ns, nc))
}

/// Parses unified diff text into structured `DiffResult`.
pub fn parse_unified_diff(path: &str, raw: &[u8]) -> DiffResult {
    if raw.len() > MAX_DIFF_BYTES {
        return DiffResult {
            path: path.to_string(),
            old_path: None,
            hunks: Vec::new(),
            is_binary: false,
            is_too_large: true,
            additions: 0,
            deletions: 0,
        };
    }

    let text = String::from_utf8_lossy(raw);
    if text.contains("Binary files ") && text.contains(" differ")
        || text.contains("GIT binary patch")
    {
        return DiffResult {
            path: path.to_string(),
            old_path: None,
            hunks: Vec::new(),
            is_binary: true,
            is_too_large: false,
            additions: 0,
            deletions: 0,
        };
    }

    let mut hunks = Vec::new();
    let mut current: Option<DiffHunk> = None;
    let mut old_line: u32 = 0;
    let mut new_line: u32 = 0;
    let mut additions: u32 = 0;
    let mut deletions: u32 = 0;
    let mut total_lines: usize = 0;

    for line in text.lines() {
        total_lines += 1;
        if total_lines > MAX_DIFF_LINES {
            if let Some(h) = current.take() {
                hunks.push(h);
            }
            return DiffResult {
                path: path.to_string(),
                old_path: None,
                hunks,
                is_binary: false,
                is_too_large: true,
                additions,
                deletions,
            };
        }

        if line.starts_with("@@ ") {
            if let Some(h) = current.take() {
                hunks.push(h);
            }
            if let Some((os, oc, ns, nc)) = parse_hunk_header(line) {
                old_line = os;
                new_line = ns;
                current = Some(DiffHunk {
                    header: line.to_string(),
                    old_start: os,
                    old_count: oc,
                    new_start: ns,
                    new_count: nc,
                    lines: Vec::new(),
                });
            }
            continue;
        }

        if let Some(hunk) = current.as_mut() {
            if let Some(rest) = line.strip_prefix('+') {
                additions += 1;
                hunk.lines.push(DiffLine {
                    kind: DiffLineKind::Added,
                    content: rest.to_string(),
                    old_line: None,
                    new_line: Some(new_line),
                });
                new_line += 1;
            } else if let Some(rest) = line.strip_prefix('-') {
                deletions += 1;
                hunk.lines.push(DiffLine {
                    kind: DiffLineKind::Deleted,
                    content: rest.to_string(),
                    old_line: Some(old_line),
                    new_line: None,
                });
                old_line += 1;
            } else if let Some(rest) = line.strip_prefix(' ') {
                hunk.lines.push(DiffLine {
                    kind: DiffLineKind::Context,
                    content: rest.to_string(),
                    old_line: Some(old_line),
                    new_line: Some(new_line),
                });
                old_line += 1;
                new_line += 1;
            } else if line.starts_with('\\') {
                hunk.lines.push(DiffLine {
                    kind: DiffLineKind::Header,
                    content: line.to_string(),
                    old_line: None,
                    new_line: None,
                });
            }
        }
    }

    if let Some(h) = current {
        hunks.push(h);
    }

    DiffResult {
        path: path.to_string(),
        old_path: None,
        hunks,
        is_binary: false,
        is_too_large: false,
        additions,
        deletions,
    }
}

/// Loads staged or unstaged diff for a single file (also handles untracked files).
pub async fn load_file_diff(workdir: &Path, path: &str, staged: bool) -> Result<DiffResult> {
    let args: Vec<&str> = if staged {
        vec![
            "diff",
            "--cached",
            "--no-color",
            "--no-ext-diff",
            "--",
            path,
        ]
    } else {
        vec!["diff", "--no-color", "--no-ext-diff", "--", path]
    };

    let out = run_git(workdir, &args).await?;
    if !out.stdout.is_empty() || staged {
        return Ok(parse_unified_diff(path, &out.stdout));
    }

    // If unstaged diff is empty, the file may be untracked; diff against /dev/null.
    let full = workdir.join(path);
    if full.is_file() {
        let null_dev = if cfg!(windows) { "NUL" } else { "/dev/null" };
        let out = run_git_allow_exit_1(
            workdir,
            &[
                "diff",
                "--no-index",
                "--no-color",
                "--no-ext-diff",
                "--",
                null_dev,
                path,
            ],
        )
        .await?;
        return Ok(parse_unified_diff(path, &out.stdout));
    }

    Ok(DiffResult {
        path: path.to_string(),
        old_path: None,
        hunks: Vec::new(),
        is_binary: false,
        is_too_large: false,
        additions: 0,
        deletions: 0,
    })
}

/// Loads unified diff for an entire commit.
pub async fn load_commit_diff(workdir: &Path, commit_id: &str) -> Result<DiffResult> {
    let out = run_git(
        workdir,
        &[
            "show",
            "--no-color",
            "--no-ext-diff",
            "--format=",
            "--root",
            commit_id,
            "--",
        ],
    )
    .await?;
    Ok(parse_unified_diff(commit_id, &out.stdout))
}

/// Lists files changed by a commit using machine-readable NUL-delimited output.
pub async fn load_commit_files(workdir: &Path, commit_id: &str) -> Result<Vec<CommitFileEntry>> {
    let out = run_git(
        workdir,
        &[
            "diff-tree",
            "--no-commit-id",
            "--name-status",
            "-r",
            "-z",
            "--root",
            commit_id,
            "--",
        ],
    )
    .await?;

    let mut files = Vec::new();
    let mut parts = out.stdout.split(|&b| b == 0).filter(|p| !p.is_empty());
    while let Some(status_bytes) = parts.next() {
        let status = String::from_utf8_lossy(status_bytes)
            .chars()
            .next()
            .unwrap_or('M')
            .to_string();
        if status == "R" || status == "C" {
            let _old = parts.next();
            if let Some(new_path) = parts.next() {
                files.push(CommitFileEntry {
                    path: String::from_utf8_lossy(new_path).to_string(),
                    status,
                });
            }
        } else if let Some(path_bytes) = parts.next() {
            files.push(CommitFileEntry {
                path: String::from_utf8_lossy(path_bytes).to_string(),
                status,
            });
        }
    }
    Ok(files)
}

/// Loads unified diff for a single file in a given commit.
pub async fn load_commit_file_diff(
    workdir: &Path,
    commit_id: &str,
    path: &str,
) -> Result<DiffResult> {
    let out = run_git(
        workdir,
        &[
            "show",
            "--no-color",
            "--no-ext-diff",
            "--format=",
            "--root",
            commit_id,
            "--",
            path,
        ],
    )
    .await?;
    Ok(parse_unified_diff(path, &out.stdout))
}
