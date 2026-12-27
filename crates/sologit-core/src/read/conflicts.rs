use std::path::Path;

use crate::cli::run_git;
use crate::error::{AppError, Result};
use crate::model::{AutoResolveReport, ConflictBlock, ConflictFile};
use crate::write::index::stage_file;

/// Parses Git conflict markers (`<<<<<<<`, optional `|||||||`, `=======`, `>>>>>>>`)
/// into structured `ConflictBlock` items.
pub fn parse_conflict_blocks(content: &str) -> Vec<ConflictBlock> {
    let lines: Vec<&str> = content.lines().collect();
    let mut blocks = Vec::new();
    let mut i = 0usize;
    let mut index = 0u32;

    while i < lines.len() {
        if let Some(label) = lines[i].strip_prefix("<<<<<<< ") {
            let start_line = (i + 1) as u32;
            let ours_label = label.trim().to_string();
            i += 1;

            let mut ours = Vec::new();
            let mut base = Vec::new();
            let mut theirs = Vec::new();
            let mut state = 0u8; // 0=ours, 1=base, 2=theirs
            let mut closed = false;

            while i < lines.len() {
                let line = lines[i];
                if line.starts_with("|||||||") {
                    state = 1;
                } else if line == "=======" {
                    state = 2;
                } else if let Some(tlabel) = line.strip_prefix(">>>>>>> ") {
                    let theirs_label = tlabel.trim().to_string();
                    let end_line = (i + 1) as u32;
                    blocks.push(ConflictBlock {
                        index,
                        ours_label,
                        theirs_label,
                        ours: ours.join("\n"),
                        base: if base.is_empty() {
                            None
                        } else {
                            Some(base.join("\n"))
                        },
                        theirs: theirs.join("\n"),
                        start_line,
                        end_line,
                    });
                    index += 1;
                    closed = true;
                    break;
                } else {
                    match state {
                        0 => ours.push(line),
                        1 => base.push(line),
                        _ => theirs.push(line),
                    }
                }
                i += 1;
            }
            if !closed {
                break;
            }
        }
        i += 1;
    }

    blocks
}

/// Applies a resolution strategy to text containing conflict markers.
/// Returns `(resolved_text, resolved_count, remaining_count)`.
pub fn apply_conflict_strategy(content: &str, strategy: &str) -> (String, u32, u32) {
    let lines: Vec<&str> = content.lines().collect();
    let had_trailing_nl = content.ends_with('\n');
    let mut out: Vec<String> = Vec::new();
    let mut i = 0usize;
    let mut resolved = 0u32;
    let mut remaining = 0u32;

    while i < lines.len() {
        if lines[i].starts_with("<<<<<<< ") {
            let start = i;
            i += 1;
            let mut ours = Vec::new();
            let mut base = Vec::new();
            let mut theirs = Vec::new();
            let mut state = 0u8;
            let mut end = None;

            while i < lines.len() {
                let line = lines[i];
                if line.starts_with("|||||||") {
                    state = 1;
                } else if line == "=======" {
                    state = 2;
                } else if line.starts_with(">>>>>>> ") {
                    end = Some(i);
                    break;
                } else {
                    match state {
                        0 => ours.push(line),
                        1 => base.push(line),
                        _ => theirs.push(line),
                    }
                }
                i += 1;
            }

            if let Some(end_idx) = end {
                let ours_str = ours.join("\n");
                let theirs_str = theirs.join("\n");
                match strategy {
                    "ours" => {
                        if !ours_str.is_empty() {
                            out.push(ours_str);
                        }
                        resolved += 1;
                    }
                    "theirs" => {
                        if !theirs_str.is_empty() {
                            out.push(theirs_str);
                        }
                        resolved += 1;
                    }
                    "both_ours_first" => {
                        if !ours_str.is_empty() {
                            out.push(ours_str);
                        }
                        if !theirs_str.is_empty() {
                            out.push(theirs_str);
                        }
                        resolved += 1;
                    }
                    "both_theirs_first" => {
                        if !theirs_str.is_empty() {
                            out.push(theirs_str);
                        }
                        if !ours_str.is_empty() {
                            out.push(ours_str);
                        }
                        resolved += 1;
                    }
                    // "smart": auto-resolve identical sides, empty-side additions/deletions, or base-unchanged sides.
                    _ => {
                        let base_str = base.join("\n");
                        if ours_str == theirs_str {
                            if !ours_str.is_empty() {
                                out.push(ours_str);
                            }
                            resolved += 1;
                        } else if ours_str.is_empty() && !theirs_str.is_empty() {
                            out.push(theirs_str);
                            resolved += 1;
                        } else if theirs_str.is_empty() && !ours_str.is_empty() {
                            out.push(ours_str);
                            resolved += 1;
                        } else if !base.is_empty() && ours_str == base_str {
                            if !theirs_str.is_empty() {
                                out.push(theirs_str);
                            }
                            resolved += 1;
                        } else if !base.is_empty() && theirs_str == base_str {
                            if !ours_str.is_empty() {
                                out.push(ours_str);
                            }
                            resolved += 1;
                        } else {
                            // Ambiguous conflict: leave intact for manual resolution.
                            for raw_line in &lines[start..=end_idx] {
                                out.push((*raw_line).to_string());
                            }
                            remaining += 1;
                        }
                    }
                }
                i = end_idx + 1;
                continue;
            }
        }
        out.push(lines[i].to_string());
        i += 1;
    }

    let mut text = out.join("\n");
    if had_trailing_nl && !text.is_empty() {
        text.push('\n');
    }
    (text, resolved, remaining)
}

/// Lists all unmerged / conflicted files in the working tree.
pub async fn load_conflicted_files(workdir: &Path) -> Result<Vec<String>> {
    let out = run_git(workdir, &["diff", "--name-only", "--diff-filter=U", "-z"]).await?;
    Ok(out
        .stdout
        .split(|&b| b == 0)
        .filter(|s| !s.is_empty())
        .map(|s| String::from_utf8_lossy(s).to_string())
        .collect())
}

/// Reads a single conflicted file and parses its conflict marker blocks.
pub async fn load_conflict_file(workdir: &Path, path: &str) -> Result<ConflictFile> {
    let full = workdir.join(path);
    let content = std::fs::read_to_string(&full)
        .map_err(|e| AppError::Io(format!("Failed to read {path}: {e}")))?;
    let blocks = parse_conflict_blocks(&content);
    Ok(ConflictFile {
        path: path.to_string(),
        blocks,
        content,
    })
}

/// Resolves a single conflicted file using `strategy` (`ours`, `theirs`, `both_ours_first`,
/// `both_theirs_first`, or `smart`). Stages the file when zero conflicts remain.
pub async fn resolve_conflict_file(
    workdir: &Path,
    path: &str,
    strategy: &str,
) -> Result<(u32, u32)> {
    let full = workdir.join(path);
    let content = std::fs::read_to_string(&full)
        .map_err(|e| AppError::Io(format!("Failed to read {path}: {e}")))?;
    let (new_text, resolved, remaining) = apply_conflict_strategy(&content, strategy);
    std::fs::write(&full, new_text)
        .map_err(|e| AppError::Io(format!("Failed to write {path}: {e}")))?;
    if remaining == 0 {
        stage_file(workdir, path).await?;
    }
    Ok((resolved, remaining))
}

/// Resolves a single conflict block by `block_index` inside `path`.
pub async fn resolve_conflict_block(
    workdir: &Path,
    path: &str,
    block_index: u32,
    choice: &str,
) -> Result<u32> {
    let full = workdir.join(path);
    let content = std::fs::read_to_string(&full)
        .map_err(|e| AppError::Io(format!("Failed to read {path}: {e}")))?;
    let blocks = parse_conflict_blocks(&content);
    let Some(target) = blocks.iter().find(|b| b.index == block_index) else {
        return Err(AppError::InvalidArgument(format!(
            "Conflict block {block_index} not found in {path}"
        )));
    };

    let replacement = match choice {
        "ours" => target.ours.clone(),
        "theirs" => target.theirs.clone(),
        "both_ours_first" => {
            if target.ours.is_empty() {
                target.theirs.clone()
            } else if target.theirs.is_empty() {
                target.ours.clone()
            } else {
                format!("{}\n{}", target.ours, target.theirs)
            }
        }
        "both_theirs_first" => {
            if target.theirs.is_empty() {
                target.ours.clone()
            } else if target.ours.is_empty() {
                target.theirs.clone()
            } else {
                format!("{}\n{}", target.theirs, target.ours)
            }
        }
        _ => {
            return Err(AppError::InvalidArgument(format!(
                "Unknown resolution choice: {choice}"
            )));
        }
    };

    let lines: Vec<&str> = content.lines().collect();
    let had_nl = content.ends_with('\n');
    let mut out = Vec::new();
    let start_idx = (target.start_line as usize).saturating_sub(1);
    let end_idx = (target.end_line as usize).saturating_sub(1);
    for (i, line) in lines.iter().enumerate() {
        if i == start_idx {
            if !replacement.is_empty() {
                out.push(replacement.clone());
            }
        } else if i < start_idx || i > end_idx {
            out.push((*line).to_string());
        }
    }
    let mut updated = out.join("\n");
    if had_nl && !updated.is_empty() {
        updated.push('\n');
    }
    std::fs::write(&full, &updated)
        .map_err(|e| AppError::Io(format!("Failed to write {path}: {e}")))?;

    let remaining = parse_conflict_blocks(&updated).len() as u32;
    if remaining == 0 {
        stage_file(workdir, path).await?;
    }
    Ok(remaining)
}

/// Auto-resolves all conflicted files in the repository with the chosen strategy.
pub async fn auto_resolve_conflicts(
    workdir: &Path,
    strategy: &str,
) -> Result<AutoResolveReport> {
    let files = load_conflicted_files(workdir).await?;
    let mut resolved_files = Vec::new();
    let mut remaining_files = Vec::new();
    let mut total_blocks_resolved = 0u32;

    for f in files {
        let (res, rem) = resolve_conflict_file(workdir, &f, strategy).await?;
        total_blocks_resolved += res;
        if rem == 0 {
            resolved_files.push(f);
        } else {
            remaining_files.push(f);
        }
    }

    Ok(AutoResolveReport {
        resolved_files,
        remaining_files,
        blocks_resolved: total_blocks_resolved,
    })
}
