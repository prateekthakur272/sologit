use std::time::Duration;

use sologit_core::cli::run_git_raw;
use sologit_core::read::remote_info::detect_github_remote as core_detect_remote;

use super::error::{BridgeError, resolve_workdir};
use crate::github::auth;
use crate::github::client::{self, CreatePrInput};
use crate::github::types::{
    CheckRunSummaryDto, GitHubAccountDto, GitHubRepoDto, GitRemoteInfoDto, PullRequestDetailDto,
    PullRequestDto, WorkflowJobDto, WorkflowRunDto,
};

fn gh_err(message: String) -> BridgeError {
    BridgeError {
        kind: "github".into(),
        message,
        detail: None,
    }
}

#[tauri::command]
pub async fn detect_github_remote(
    repo_path: String,
) -> Result<Option<GitRemoteInfoDto>, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    Ok(core_detect_remote(&workdir)
        .await
        .map(|r| GitRemoteInfoDto {
            name: r.name,
            raw_url: r.raw_url,
            host: r.host,
            owner: r.owner,
            repo: r.repo,
            web_url: r.web_url,
        }))
}

#[tauri::command]
pub async fn gh_connect_pat(
    token: String,
    profile_id: Option<String>,
    is_default: bool,
) -> Result<GitHubAccountDto, BridgeError> {
    let account = client::verify_user(&token, "pat", profile_id, is_default)
        .await
        .map_err(gh_err)?;
    auth::store_token(&account.id, &token).map_err(gh_err)?;
    Ok(account)
}

#[tauri::command]
pub async fn gh_import_cli_token(
    profile_id: Option<String>,
    is_default: bool,
) -> Result<GitHubAccountDto, BridgeError> {
    let token = auth::import_gh_cli_token().await.map_err(gh_err)?;
    let account = client::verify_user(&token, "gh-cli", profile_id, is_default)
        .await
        .map_err(gh_err)?;
    auth::store_token(&account.id, &token).map_err(gh_err)?;
    Ok(account)
}

#[tauri::command]
pub fn gh_disconnect_account(account_id: String) -> Result<(), BridgeError> {
    auth::delete_token(&account_id);
    Ok(())
}

#[tauri::command]
pub async fn gh_list_repos(
    account_id: String,
    query: Option<String>,
    page: Option<u32>,
) -> Result<Vec<GitHubRepoDto>, BridgeError> {
    let token = auth::load_token(&account_id).map_err(gh_err)?;
    client::list_repos(&token, query.as_deref(), page)
        .await
        .map_err(gh_err)
}

#[tauri::command]
pub async fn gh_list_prs(
    account_id: String,
    owner: String,
    repo: String,
    state: String,
) -> Result<Vec<PullRequestDto>, BridgeError> {
    let token = auth::load_token(&account_id).map_err(gh_err)?;
    client::list_prs(&token, &owner, &repo, &state)
        .await
        .map_err(gh_err)
}

#[tauri::command]
pub async fn gh_get_pr(
    account_id: String,
    owner: String,
    repo: String,
    number: u64,
) -> Result<PullRequestDetailDto, BridgeError> {
    let token = auth::load_token(&account_id).map_err(gh_err)?;
    client::get_pr(&token, &owner, &repo, number)
        .await
        .map_err(gh_err)
}

#[allow(clippy::too_many_arguments)]
#[tauri::command]
pub async fn gh_create_pr(
    account_id: String,
    owner: String,
    repo: String,
    title: String,
    body: String,
    head: String,
    base: String,
    draft: bool,
) -> Result<PullRequestDetailDto, BridgeError> {
    let token = auth::load_token(&account_id).map_err(gh_err)?;
    client::create_pr(
        &token,
        CreatePrInput {
            owner: &owner,
            repo: &repo,
            title: &title,
            body: &body,
            head: &head,
            base: &base,
            draft,
        },
    )
    .await
    .map_err(gh_err)
}

#[tauri::command]
pub async fn gh_checkout_pr(repo_path: String, number: u64) -> Result<String, BridgeError> {
    let workdir = resolve_workdir(&repo_path)?;
    let branch = format!("pr-{number}");
    let refspec = format!("pull/{number}/head:{branch}");
    run_git_raw(
        Some(&workdir),
        &["fetch", "origin", &refspec],
        Duration::from_secs(120),
        None,
    )
    .await?;
    run_git_raw(
        Some(&workdir),
        &["checkout", &branch],
        Duration::from_secs(30),
        None,
    )
    .await?;
    Ok(branch)
}

#[tauri::command]
pub async fn gh_commit_checks(
    account_id: String,
    owner: String,
    repo: String,
    git_ref: String,
) -> Result<CheckRunSummaryDto, BridgeError> {
    let token = auth::load_token(&account_id).map_err(gh_err)?;
    client::get_commit_checks(&token, &owner, &repo, &git_ref)
        .await
        .map_err(gh_err)
}

#[tauri::command]
pub async fn gh_list_workflow_runs(
    account_id: String,
    owner: String,
    repo: String,
    branch: Option<String>,
) -> Result<Vec<WorkflowRunDto>, BridgeError> {
    let token = auth::load_token(&account_id).map_err(gh_err)?;
    client::list_workflow_runs(&token, &owner, &repo, branch.as_deref())
        .await
        .map_err(gh_err)
}

#[tauri::command]
pub async fn gh_list_workflow_jobs(
    account_id: String,
    owner: String,
    repo: String,
    run_id: u64,
) -> Result<Vec<WorkflowJobDto>, BridgeError> {
    let token = auth::load_token(&account_id).map_err(gh_err)?;
    client::list_workflow_jobs(&token, &owner, &repo, run_id)
        .await
        .map_err(gh_err)
}
