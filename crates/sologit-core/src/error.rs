use thiserror::Error;

/// Structured error kinds surfaced across `sologit-core`, `sologit-bridge`, and Flutter.
#[derive(Debug, Clone, PartialEq, Eq, Error)]
pub enum AppError {
    #[error("Git executable not found on PATH")]
    MissingGit,

    #[error("Not a Git repository: {0}")]
    NotARepository(String),

    #[error("Repository is empty (no commits yet)")]
    EmptyRepository,

    #[error("Invalid argument: {0}")]
    InvalidArgument(String),

    #[error("Git command timed out after {0}s")]
    Timeout(u64),

    #[error("Operation was cancelled")]
    Cancelled,

    #[error("Authentication failed: {0}")]
    AuthFailed(String),

    #[error("Git error: {message}")]
    Git {
        message: String,
        detail: Option<String>,
    },

    #[error("Watcher error: {0}")]
    Watch(String),

    #[error("IO error: {0}")]
    Io(String),
}

impl AppError {
    pub fn kind(&self) -> &'static str {
        match self {
            AppError::MissingGit => "missing_git",
            AppError::NotARepository(_) => "not_a_repository",
            AppError::EmptyRepository => "empty_repository",
            AppError::InvalidArgument(_) => "invalid_argument",
            AppError::Timeout(_) => "timeout",
            AppError::Cancelled => "cancelled",
            AppError::AuthFailed(_) => "auth_failed",
            AppError::Git { .. } => "git",
            AppError::Watch(_) => "watch",
            AppError::Io(_) => "io",
        }
    }

    pub fn detail(&self) -> Option<String> {
        match self {
            AppError::Git { detail, .. } => detail.clone(),
            _ => None,
        }
    }
}

impl From<std::io::Error> for AppError {
    fn from(e: std::io::Error) -> Self {
        if e.kind() == std::io::ErrorKind::NotFound {
            AppError::MissingGit
        } else {
            AppError::Io(e.to_string())
        }
    }
}

pub type Result<T> = std::result::Result<T, AppError>;
