use std::path::Path;

use crate::cli::run_git;
use crate::error::{AppError, Result};
use crate::model::ReflogEntry;
use crate::read::graph::format_relative_time;

/// Reads machine-readable `git reflog` entries for Time-Travel inspection and recovery.
pub async fn load_reflog(workdir: &Path, max_count: u32) -> Result<Vec<ReflogEntry>> {
    let limit = max_count.clamp(1, 500).to_string();
    let out = run_git(
        workdir,
        &[
            "reflog",
            "show",
            "-n",
            &limit,
            "--format=%H%x00%h%x00%gd%x00%gs%x00%ct%x00",
        ],
    )
    .await;

    // Empty / unborn repos return non-zero from `git reflog`.
    let Ok(out) = out else {
        return Ok(Vec::new());
    };

    let text = String::from_utf8_lossy(&out.stdout);
    let mut entries = Vec::new();
    let mut fields = text.split('\0');

    while let Some(raw_id) = fields.next() {
        let commit_id = raw_id.trim();
        if commit_id.is_empty() {
            continue;
        }
        let short_id = fields.next().unwrap_or("").trim().to_string();
        let selector = fields.next().unwrap_or("").trim().to_string();
        let action = fields.next().unwrap_or("").trim().to_string();
        let ts = fields
            .next()
            .unwrap_or("0")
            .trim()
            .parse::<i64>()
            .unwrap_or(0);

        entries.push(ReflogEntry {
            commit_id: commit_id.to_string(),
            short_id,
            selector,
            action,
            timestamp_secs: ts,
            relative_time: format_relative_time(ts),
        });
    }

    Ok(entries)
}

/// Time-travels HEAD to a previous reflog commit safely:
/// - `"soft"`: `git reset --soft <id>` (keeps index & working tree staged)
/// - `"keep"`: `git reset --keep <id>` (aborts safely if local changes conflict)
/// - `"detach"`: `git checkout --detach <id>` (inspect snapshot without moving branch)
pub async fn time_travel_to(workdir: &Path, commit_id: &str, mode: &str) -> Result<()> {
    let cid = commit_id.trim();
    if cid.is_empty() || cid.starts_with('-') {
        return Err(AppError::InvalidArgument("Invalid commit ID".to_string()));
    }

    match mode {
        "soft" => {
            run_git(workdir, &["reset", "--soft", cid]).await?;
        }
        "keep" => {
            run_git(workdir, &["reset", "--keep", cid]).await?;
        }
        "detach" => {
            run_git(workdir, &["checkout", "--detach", cid]).await?;
        }
        _ => {
            return Err(AppError::InvalidArgument(format!(
                "Unknown time-travel mode: {mode}"
            )));
        }
    }
    Ok(())
}
