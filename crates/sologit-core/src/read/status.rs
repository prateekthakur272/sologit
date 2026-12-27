use std::path::Path;

use crate::cli::run_git;
use crate::error::Result;
use crate::model::{FileStatusKind, StatusEntry};

fn parse_status_char(c: u8) -> Option<FileStatusKind> {
    match c {
        b'M' => Some(FileStatusKind::Modified),
        b'A' => Some(FileStatusKind::Added),
        b'D' => Some(FileStatusKind::Deleted),
        b'R' => Some(FileStatusKind::Renamed),
        b'C' => Some(FileStatusKind::Copied),
        b'T' => Some(FileStatusKind::TypeChanged),
        b'U' => Some(FileStatusKind::Conflicted),
        b'.' | b' ' => None,
        _ => None,
    }
}

fn decode_path(bytes: &[u8]) -> (String, bool) {
    match std::str::from_utf8(bytes) {
        Ok(s) => (s.to_string(), false),
        Err(_) => (String::from_utf8_lossy(bytes).to_string(), true),
    }
}

/// Parses machine-readable `git status --porcelain=v2 -z --branch` output.
pub fn parse_porcelain_v2_z(raw: &[u8]) -> Vec<StatusEntry> {
    let mut entries = Vec::new();
    let mut parts = raw.split(|&b| b == 0).peekable();

    while let Some(part) = parts.next() {
        if part.is_empty() {
            continue;
        }
        // Header lines (`# branch.*`)
        if part.starts_with(b"# ") {
            continue;
        }

        match part[0] {
            // Ordinary changed entry: 1 <XY> <sub> <mH> <mI> <mW> <hH> <hI> <path>
            b'1' => {
                if let Some(xy) = part.get(2..4) {
                    let staged = parse_status_char(xy[0]);
                    let unstaged = parse_status_char(xy[1]);
                    // Find path after 8 spaces.
                    let mut spaces = 0;
                    let mut path_start = 0;
                    for (i, &b) in part.iter().enumerate() {
                        if b == b' ' {
                            spaces += 1;
                            if spaces == 8 {
                                path_start = i + 1;
                                break;
                            }
                        }
                    }
                    let (path, non_utf8) = decode_path(&part[path_start..]);
                    entries.push(StatusEntry {
                        path,
                        old_path: None,
                        staged_status: staged,
                        unstaged_status: unstaged,
                        non_utf8_path: non_utf8,
                    });
                }
            }
            // Renamed / copied entry: 2 <XY> <sub> <mH> <mI> <mW> <hH> <hI> <X><score> <path>\0<origPath>
            b'2' => {
                if let Some(xy) = part.get(2..4) {
                    let staged = parse_status_char(xy[0]);
                    let unstaged = parse_status_char(xy[1]);
                    let mut spaces = 0;
                    let mut path_start = 0;
                    for (i, &b) in part.iter().enumerate() {
                        if b == b' ' {
                            spaces += 1;
                            if spaces == 9 {
                                path_start = i + 1;
                                break;
                            }
                        }
                    }
                    let (path, non_utf8_new) = decode_path(&part[path_start..]);
                    let (old_path, non_utf8_old) = parts
                        .next()
                        .map(|b| {
                            let (s, bad) = decode_path(b);
                            (Some(s), bad)
                        })
                        .unwrap_or((None, false));

                    entries.push(StatusEntry {
                        path,
                        old_path,
                        staged_status: staged,
                        unstaged_status: unstaged,
                        non_utf8_path: non_utf8_new || non_utf8_old,
                    });
                }
            }
            // Unmerged entry: u <XY> <sub> <m1> <m2> <m3> <mW> <h1> <h2> <h3> <path>
            b'u' => {
                let mut spaces = 0;
                let mut path_start = 0;
                for (i, &b) in part.iter().enumerate() {
                    if b == b' ' {
                        spaces += 1;
                        if spaces == 10 {
                            path_start = i + 1;
                            break;
                        }
                    }
                }
                let (path, non_utf8) = decode_path(&part[path_start..]);
                entries.push(StatusEntry {
                    path,
                    old_path: None,
                    staged_status: Some(FileStatusKind::Conflicted),
                    unstaged_status: Some(FileStatusKind::Conflicted),
                    non_utf8_path: non_utf8,
                });
            }
            // Untracked entry: ? <path>
            b'?' => {
                let path_bytes = part.get(2..).unwrap_or(&[]);
                let (path, non_utf8) = decode_path(path_bytes);
                entries.push(StatusEntry {
                    path,
                    old_path: None,
                    staged_status: None,
                    unstaged_status: Some(FileStatusKind::Untracked),
                    non_utf8_path: non_utf8,
                });
            }
            _ => {}
        }
    }

    entries
}

/// Parses `# branch.ab +<ahead> -<behind>` header from `git status --porcelain=v2 -z --branch`.
pub fn parse_ahead_behind(raw: &[u8]) -> (u32, u32) {
    let mut ahead = 0u32;
    let mut behind = 0u32;
    for part in raw.split(|&b| b == 0) {
        if let Ok(s) = std::str::from_utf8(part)
            && let Some(rest) = s.strip_prefix("# branch.ab ")
        {
            let mut it = rest.split_whitespace();
            if let Some(a) = it.next() {
                ahead = a.trim_start_matches('+').parse().unwrap_or(0);
            }
            if let Some(b) = it.next() {
                behind = b.trim_start_matches('-').parse().unwrap_or(0);
            }
            break;
        }
    }
    (ahead, behind)
}

/// Runs `git status --porcelain=v2 -z --branch` safely and returns parsed entries plus `(ahead, behind)`.
pub async fn load_status_with_ab(workdir: &Path) -> Result<(Vec<StatusEntry>, u32, u32)> {
    let out = run_git(workdir, &["status", "--porcelain=v2", "-z", "--branch"]).await?;
    let (ahead, behind) = parse_ahead_behind(&out.stdout);
    Ok((parse_porcelain_v2_z(&out.stdout), ahead, behind))
}

/// Runs `git status --porcelain=v2 -z --branch` safely and returns parsed entries.
pub async fn load_status(workdir: &Path) -> Result<Vec<StatusEntry>> {
    let (entries, _, _) = load_status_with_ab(workdir).await?;
    Ok(entries)
}
