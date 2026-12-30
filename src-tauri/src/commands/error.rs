//! Errors surfaced to the frontend, and shared path resolution.

use serde::Serialize;
use sologit_core::AppError;
use sologit_core::read::repo::open_gix_repo;
use std::path::PathBuf;

/// Structured error surfaced to the frontend.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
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

pub(super) fn resolve_workdir(path: &str) -> Result<PathBuf, BridgeError> {
    let repo = open_gix_repo(&PathBuf::from(path))?;
    Ok(repo
        .workdir()
        .map(|w| w.to_path_buf())
        .unwrap_or_else(|| repo.path().to_path_buf()))
}
