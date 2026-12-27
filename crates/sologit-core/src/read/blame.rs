use std::path::Path;

use crate::cli::run_git;
use crate::error::Result;
use crate::model::BlameLine;

/// Runs `git blame --line-porcelain -- <path>` and parses per-line attribution.
pub async fn load_file_blame(workdir: &Path, path: &str) -> Result<Vec<BlameLine>> {
    let out = run_git(workdir, &["blame", "--line-porcelain", "--", path]).await?;
    let text = String::from_utf8_lossy(&out.stdout);

    let mut result = Vec::new();
    let mut commit_id = String::new();
    let mut author = String::new();
    let mut summary = String::new();
    let mut ts: i64 = 0;
    let mut line_num: u32 = 0;

    for line in text.lines() {
        if line.len() >= 40
            && line.bytes().take(40).all(|b| b.is_ascii_hexdigit())
            && line.as_bytes().get(40) == Some(&b' ')
        {
            let mut parts = line.split_whitespace();
            commit_id = parts.next().unwrap_or_default().to_string();
            let _orig = parts.next();
            line_num = parts.next().and_then(|s| s.parse().ok()).unwrap_or(0);
        } else if let Some(rest) = line.strip_prefix("author ") {
            author = rest.to_string();
        } else if let Some(rest) = line.strip_prefix("author-time ") {
            ts = rest.parse().unwrap_or(0);
        } else if let Some(rest) = line.strip_prefix("summary ") {
            summary = rest.to_string();
        } else if let Some(content) = line.strip_prefix('\t') {
            let short_id = commit_id[..commit_id.len().min(7)].to_string();
            result.push(BlameLine {
                line_number: line_num,
                commit_id: commit_id.clone(),
                short_id,
                author: author.clone(),
                summary: summary.clone(),
                timestamp_secs: ts,
                content: content.to_string(),
            });
        }
    }

    Ok(result)
}
