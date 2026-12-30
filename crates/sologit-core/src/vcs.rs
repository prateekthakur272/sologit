use crate::error::Result;
use crate::model::{CommitGraphPage, CommitResult, DiffResult, RepoSnapshot, StatusEntry};

/// Thin abstraction so another VCS backend (e.g. `jj`) can plug in later.
pub trait VcsBackend: Send + Sync {
    fn open_repo(&self, path: &str) -> Result<RepoSnapshot>;
    fn load_commit_graph(
        &self,
        repo_path: &str,
        max_count: u32,
        skip: u32,
    ) -> Result<CommitGraphPage>;
    fn load_status(
        &self,
        repo_path: &str,
    ) -> impl std::future::Future<Output = Result<Vec<StatusEntry>>> + Send;
    fn load_diff(
        &self,
        repo_path: &str,
        path: &str,
        staged: bool,
    ) -> impl std::future::Future<Output = Result<DiffResult>> + Send;
    fn stage_file(
        &self,
        repo_path: &str,
        path: &str,
    ) -> impl std::future::Future<Output = Result<()>> + Send;
    fn unstage_file(
        &self,
        repo_path: &str,
        path: &str,
    ) -> impl std::future::Future<Output = Result<()>> + Send;
    fn commit(
        &self,
        repo_path: &str,
        subject: &str,
        body: &str,
        amend: bool,
    ) -> impl std::future::Future<Output = Result<CommitResult>> + Send;
}
