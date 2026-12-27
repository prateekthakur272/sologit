use std::path::Path;

use crate::cli::run_git;
use crate::error::Result;
use crate::model::SignatureInfo;

/// Reads GPG / SSH signature verification status for a commit using `%G?`.
pub async fn load_commit_signature(workdir: &Path, commit_id: &str) -> Result<SignatureInfo> {
    let out = run_git(
        workdir,
        &[
            "log",
            "-1",
            "--format=%G?%x00%GS%x00%GK",
            commit_id.trim(),
            "--",
        ],
    )
    .await?;

    let text = String::from_utf8_lossy(&out.stdout);
    let mut parts = text.split('\0');
    let code = parts.next().unwrap_or("N").trim();
    let signer = parts.next().unwrap_or("").trim().to_string();
    let key_id = parts.next().unwrap_or("").trim().to_string();

    let status = match code {
        "G" => "Good",
        "B" => "Bad",
        "U" | "X" | "Y" => "Untrusted",
        "R" => "Revoked",
        "E" => "MissingKey",
        "N" => "Unsigned",
        _ => "Unknown",
    }
    .to_string();

    Ok(SignatureInfo {
        status,
        signer,
        key_id,
    })
}
