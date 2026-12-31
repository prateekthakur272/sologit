use std::sync::OnceLock;
use std::time::Duration;

use reqwest::header::{ACCEPT, AUTHORIZATION, HeaderMap, HeaderValue, USER_AGENT};
use reqwest::{Client, Response, Url};
use serde::Deserialize;

use super::types::{
    CheckRunItemDto, CheckRunSummaryDto, GitHubAccountDto, GitHubRepoDto, PullRequestDetailDto,
    PullRequestDto, WorkflowJobDto, WorkflowRunDto,
};

const API_BASE: &str = "https://api.github.com";
const API_VERSION: &str = "2022-11-28";

fn http_client() -> Result<&'static Client, String> {
    static CLIENT: OnceLock<Result<Client, String>> = OnceLock::new();
    CLIENT
        .get_or_init(|| {
            Client::builder()
                .timeout(Duration::from_secs(15))
                .build()
                .map_err(|e| format!("Cannot create HTTP client: {e}"))
        })
        .as_ref()
        .map_err(Clone::clone)
}

pub fn validate_api_url(url: &str) -> Result<Url, String> {
    let parsed = Url::parse(url).map_err(|_| "Invalid GitHub URL".to_string())?;
    if parsed.scheme() != "https" || parsed.host_str() != Some("api.github.com") {
        return Err("Blocked non-GitHub API request".into());
    }
    Ok(parsed)
}

fn validate_segment(seg: &str, label: &str) -> Result<String, String> {
    let trimmed = seg.trim();
    if trimmed.is_empty()
        || trimmed.contains('/')
        || trimmed.contains('\\')
        || trimmed.contains("..")
        || trimmed.chars().any(char::is_control)
    {
        return Err(format!("Invalid GitHub {label}"));
    }
    Ok(trimmed.to_string())
}

fn default_headers(token: &str) -> Result<HeaderMap, String> {
    let mut headers = HeaderMap::new();
    headers.insert(
        ACCEPT,
        HeaderValue::from_static("application/vnd.github+json"),
    );
    headers.insert(USER_AGENT, HeaderValue::from_static("SoloGit/1.0"));
    headers.insert(
        "X-GitHub-Api-Version",
        HeaderValue::from_static(API_VERSION),
    );
    let bearer = format!("Bearer {}", token.trim());
    let val = HeaderValue::from_str(&bearer).map_err(|_| "Invalid token characters")?;
    headers.insert(AUTHORIZATION, val);
    Ok(headers)
}

pub fn map_error_status(status: u16, remaining: Option<&str>, body: &str) -> String {
    let api_msg = serde_json::from_str::<serde_json::Value>(body)
        .ok()
        .and_then(|v| v.get("message").and_then(|m| m.as_str()).map(String::from));
    match status {
        401 => "GitHub authentication failed (token expired or revoked).".into(),
        403 if remaining == Some("0") => "GitHub API rate limit reached. Try again later.".into(),
        403 => api_msg
            .map(|m| format!("GitHub access denied: {m}"))
            .unwrap_or_else(|| "GitHub access denied (missing token scope).".into()),
        404 => "GitHub resource not found or token lacks access.".into(),
        422 => api_msg
            .map(|m| format!("GitHub rejected request: {m}"))
            .unwrap_or_else(|| "GitHub validation failed.".into()),
        _ => api_msg
            .map(|m| format!("GitHub error ({status}): {m}"))
            .unwrap_or_else(|| format!("GitHub request failed (HTTP {status}).")),
    }
}

async fn ensure_ok(res: Response) -> Result<Response, String> {
    let status = res.status().as_u16();
    if (200..300).contains(&status) {
        return Ok(res);
    }
    let remaining = res
        .headers()
        .get("x-ratelimit-remaining")
        .and_then(|v| v.to_str().ok())
        .map(String::from);
    let body = res.text().await.unwrap_or_default();
    Err(map_error_status(status, remaining.as_deref(), &body))
}

#[derive(Deserialize)]
struct RawUser {
    id: u64,
    login: String,
    name: Option<String>,
    avatar_url: Option<String>,
}

pub async fn verify_user(
    token: &str,
    auth_method: &str,
    profile_id: Option<String>,
    is_default: bool,
) -> Result<GitHubAccountDto, String> {
    let url = validate_api_url(&format!("{API_BASE}/user"))?;
    let res = http_client()?
        .get(url)
        .headers(default_headers(token)?)
        .send()
        .await
        .map_err(|_| "Could not connect to GitHub".to_string())?;
    let res = ensure_ok(res).await?;
    let scopes = res
        .headers()
        .get("x-oauth-scopes")
        .and_then(|v| v.to_str().ok())
        .map(|s| {
            s.split(',')
                .map(|x| x.trim().to_string())
                .filter(|x| !x.is_empty())
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();
    let user: RawUser = res
        .json()
        .await
        .map_err(|_| "Unexpected response from GitHub /user".to_string())?;
    Ok(GitHubAccountDto {
        id: format!("gh_{}", user.id),
        login: user.login.clone(),
        name: user.name.unwrap_or(user.login),
        avatar_url: user.avatar_url.unwrap_or_default(),
        host: "github.com".into(),
        auth_method: auth_method.into(),
        scopes,
        profile_id,
        is_default,
    })
}

#[derive(Deserialize)]
struct RawRepo {
    id: u64,
    full_name: String,
    name: String,
    owner: RawOwner,
    private: bool,
    description: Option<String>,
    default_branch: Option<String>,
    clone_url: String,
    ssh_url: String,
    html_url: String,
    updated_at: Option<String>,
}

#[derive(Deserialize)]
struct RawOwner {
    login: String,
    avatar_url: Option<String>,
}

const REPOS_PER_PAGE: usize = 100;
const MAX_REPO_PAGES: u32 = 10;

pub async fn list_repos(
    token: &str,
    query: Option<&str>,
    page: Option<u32>,
) -> Result<Vec<GitHubRepoDto>, String> {
    let mut all_raw: Vec<RawRepo> = Vec::new();
    let (start_page, end_page) = match page {
        Some(p) => {
            let p = p.max(1);
            (p, p)
        }
        None => (1, MAX_REPO_PAGES),
    };

    for current_page in start_page..=end_page {
        let url = validate_api_url(&format!(
            "{API_BASE}/user/repos?sort=updated&visibility=all&per_page={REPOS_PER_PAGE}&page={current_page}&affiliation=owner,collaborator,organization_member"
        ))?;
        let res = http_client()?
            .get(url)
            .headers(default_headers(token)?)
            .send()
            .await
            .map_err(|_| "Could not load GitHub repositories".to_string())?;
        let batch: Vec<RawRepo> = ensure_ok(res)
            .await?
            .json()
            .await
            .map_err(|_| "Unexpected repository list response".to_string())?;
        let count = batch.len();
        all_raw.extend(batch);
        if count < REPOS_PER_PAGE {
            break;
        }
    }

    let q = query.unwrap_or("").trim().to_lowercase();
    Ok(all_raw
        .into_iter()
        .filter(|r| {
            q.is_empty()
                || r.full_name.to_lowercase().contains(&q)
                || r.description
                    .as_deref()
                    .is_some_and(|d| d.to_lowercase().contains(&q))
        })
        .map(|r| GitHubRepoDto {
            id: r.id,
            full_name: r.full_name,
            name: r.name,
            owner: r.owner.login,
            is_private: r.private,
            description: r.description.unwrap_or_default(),
            default_branch: r.default_branch.unwrap_or_else(|| "main".into()),
            clone_url: r.clone_url,
            ssh_url: r.ssh_url,
            html_url: r.html_url,
            updated_at: r.updated_at.unwrap_or_default(),
        })
        .collect())
}

#[derive(Deserialize)]
struct RawBranchRef {
    #[serde(rename = "ref")]
    git_ref: String,
    sha: String,
}

#[derive(Deserialize)]
struct RawPr {
    number: u64,
    title: String,
    body: Option<String>,
    state: String,
    draft: Option<bool>,
    merged: Option<bool>,
    mergeable_state: Option<String>,
    user: RawOwner,
    head: RawBranchRef,
    base: RawBranchRef,
    html_url: String,
    additions: Option<u64>,
    deletions: Option<u64>,
    changed_files: Option<u64>,
    comments: Option<u64>,
    created_at: String,
    updated_at: String,
}

pub async fn list_prs(
    token: &str,
    owner: &str,
    repo: &str,
    state: &str,
) -> Result<Vec<PullRequestDto>, String> {
    let owner = validate_segment(owner, "owner")?;
    let repo = validate_segment(repo, "repo")?;
    let st = match state {
        "closed" => "closed",
        "all" => "all",
        _ => "open",
    };
    let url = validate_api_url(&format!(
        "{API_BASE}/repos/{owner}/{repo}/pulls?state={st}&sort=updated&direction=desc&per_page=40"
    ))?;
    let res = http_client()?
        .get(url)
        .headers(default_headers(token)?)
        .send()
        .await
        .map_err(|_| "Could not load pull requests".to_string())?;
    let raw: Vec<RawPr> = ensure_ok(res)
        .await?
        .json()
        .await
        .map_err(|_| "Unexpected pull request response".to_string())?;
    Ok(raw
        .into_iter()
        .map(|p| PullRequestDto {
            number: p.number,
            title: p.title,
            state: p.state,
            draft: p.draft.unwrap_or(false),
            author: p.user.login,
            author_avatar_url: p.user.avatar_url.unwrap_or_default(),
            head_ref: p.head.git_ref,
            base_ref: p.base.git_ref,
            head_sha: p.head.sha,
            html_url: p.html_url,
            created_at: p.created_at,
            updated_at: p.updated_at,
        })
        .collect())
}

pub async fn get_pr(
    token: &str,
    owner: &str,
    repo: &str,
    number: u64,
) -> Result<PullRequestDetailDto, String> {
    let owner = validate_segment(owner, "owner")?;
    let repo = validate_segment(repo, "repo")?;
    let url = validate_api_url(&format!("{API_BASE}/repos/{owner}/{repo}/pulls/{number}"))?;
    let res = http_client()?
        .get(url)
        .headers(default_headers(token)?)
        .send()
        .await
        .map_err(|_| "Could not load pull request details".to_string())?;
    let p: RawPr = ensure_ok(res)
        .await?
        .json()
        .await
        .map_err(|_| "Unexpected pull request detail response".to_string())?;
    Ok(PullRequestDetailDto {
        number: p.number,
        title: p.title,
        body: p.body.unwrap_or_default(),
        state: p.state,
        draft: p.draft.unwrap_or(false),
        merged: p.merged.unwrap_or(false),
        mergeable_state: p.mergeable_state.unwrap_or_default(),
        author: p.user.login,
        author_avatar_url: p.user.avatar_url.unwrap_or_default(),
        head_ref: p.head.git_ref,
        base_ref: p.base.git_ref,
        head_sha: p.head.sha,
        html_url: p.html_url,
        additions: p.additions.unwrap_or(0),
        deletions: p.deletions.unwrap_or(0),
        changed_files: p.changed_files.unwrap_or(0),
        comments: p.comments.unwrap_or(0),
        created_at: p.created_at,
        updated_at: p.updated_at,
    })
}

pub struct CreatePrInput<'a> {
    pub owner: &'a str,
    pub repo: &'a str,
    pub title: &'a str,
    pub body: &'a str,
    pub head: &'a str,
    pub base: &'a str,
    pub draft: bool,
}

pub async fn create_pr(
    token: &str,
    input: CreatePrInput<'_>,
) -> Result<PullRequestDetailDto, String> {
    let owner = validate_segment(input.owner, "owner")?;
    let repo = validate_segment(input.repo, "repo")?;
    let title = input.title.trim();
    if title.is_empty() {
        return Err("Pull request title is required".into());
    }
    let url = validate_api_url(&format!("{API_BASE}/repos/{owner}/{repo}/pulls"))?;
    let payload = serde_json::json!({
        "title": title,
        "body": input.body,
        "head": input.head.trim(),
        "base": input.base.trim(),
        "draft": input.draft,
    });
    let res = http_client()?
        .post(url)
        .headers(default_headers(token)?)
        .json(&payload)
        .send()
        .await
        .map_err(|_| "Could not create pull request".to_string())?;
    let p: RawPr = ensure_ok(res)
        .await?
        .json()
        .await
        .map_err(|_| "Unexpected pull request creation response".to_string())?;
    Ok(PullRequestDetailDto {
        number: p.number,
        title: p.title,
        body: p.body.unwrap_or_default(),
        state: p.state,
        draft: p.draft.unwrap_or(false),
        merged: p.merged.unwrap_or(false),
        mergeable_state: p.mergeable_state.unwrap_or_default(),
        author: p.user.login,
        author_avatar_url: p.user.avatar_url.unwrap_or_default(),
        head_ref: p.head.git_ref,
        base_ref: p.base.git_ref,
        head_sha: p.head.sha,
        html_url: p.html_url,
        additions: p.additions.unwrap_or(0),
        deletions: p.deletions.unwrap_or(0),
        changed_files: p.changed_files.unwrap_or(0),
        comments: p.comments.unwrap_or(0),
        created_at: p.created_at,
        updated_at: p.updated_at,
    })
}

#[derive(Deserialize)]
struct RawCheckRuns {
    check_runs: Vec<RawCheckRun>,
}

#[derive(Deserialize)]
struct RawCheckRun {
    id: u64,
    name: String,
    status: String,
    conclusion: Option<String>,
    html_url: Option<String>,
}

pub async fn get_commit_checks(
    token: &str,
    owner: &str,
    repo: &str,
    git_ref: &str,
) -> Result<CheckRunSummaryDto, String> {
    let owner = validate_segment(owner, "owner")?;
    let repo = validate_segment(repo, "repo")?;
    let encoded_ref = git_ref.trim();
    if encoded_ref.is_empty() || encoded_ref.contains("..") {
        return Err("Invalid commit ref".into());
    }
    let url = validate_api_url(&format!(
        "{API_BASE}/repos/{owner}/{repo}/commits/{encoded_ref}/check-runs?filter=latest&per_page=100"
    ))?;
    let res = http_client()?
        .get(url)
        .headers(default_headers(token)?)
        .send()
        .await
        .map_err(|_| "Could not load CI check runs".to_string())?;
    let raw: RawCheckRuns = ensure_ok(res)
        .await?
        .json()
        .await
        .map_err(|_| "Unexpected check-runs response".to_string())?;

    let mut passed = 0usize;
    let mut failed = 0usize;
    let mut pending = 0usize;
    let runs: Vec<CheckRunItemDto> = raw
        .check_runs
        .into_iter()
        .map(|r| {
            let conclusion = r.conclusion.unwrap_or_default();
            if r.status != "completed" {
                pending += 1;
            } else if matches!(
                conclusion.as_str(),
                "failure" | "timed_out" | "action_required" | "cancelled"
            ) {
                failed += 1;
            } else if conclusion == "success" {
                passed += 1;
            }
            CheckRunItemDto {
                id: r.id,
                name: r.name,
                status: r.status,
                conclusion,
                html_url: r.html_url.unwrap_or_default(),
            }
        })
        .collect();

    let total = runs.len();
    let state = if total == 0 {
        "neutral"
    } else if failed > 0 {
        "failure"
    } else if pending > 0 {
        "pending"
    } else if passed > 0 {
        "success"
    } else {
        "neutral"
    };

    Ok(CheckRunSummaryDto {
        state: state.into(),
        total,
        passed,
        failed,
        pending,
        runs,
    })
}

#[derive(Deserialize)]
struct RawWorkflowRuns {
    workflow_runs: Vec<RawWorkflowRun>,
}

#[derive(Deserialize)]
struct RawWorkflowRun {
    id: u64,
    name: Option<String>,
    display_title: Option<String>,
    head_branch: Option<String>,
    head_sha: String,
    event: String,
    status: String,
    conclusion: Option<String>,
    run_number: u64,
    html_url: String,
    actor: Option<RawOwner>,
    created_at: String,
    updated_at: String,
}

pub async fn list_workflow_runs(
    token: &str,
    owner: &str,
    repo: &str,
    branch: Option<&str>,
) -> Result<Vec<WorkflowRunDto>, String> {
    let owner = validate_segment(owner, "owner")?;
    let repo = validate_segment(repo, "repo")?;
    let mut url_str = format!("{API_BASE}/repos/{owner}/{repo}/actions/runs?per_page=30");
    if let Some(b) = branch.map(str::trim).filter(|s| !s.is_empty()) {
        let mut parsed = validate_api_url(&url_str)?;
        parsed.query_pairs_mut().append_pair("branch", b);
        url_str = parsed.to_string();
    }
    let url = validate_api_url(&url_str)?;
    let res = http_client()?
        .get(url)
        .headers(default_headers(token)?)
        .send()
        .await
        .map_err(|_| "Could not load workflow runs".to_string())?;
    let raw: RawWorkflowRuns = ensure_ok(res)
        .await?
        .json()
        .await
        .map_err(|_| "Unexpected workflow runs response".to_string())?;
    Ok(raw
        .workflow_runs
        .into_iter()
        .map(|r| WorkflowRunDto {
            id: r.id,
            name: r.name.unwrap_or_else(|| "Workflow".into()),
            display_title: r.display_title.unwrap_or_default(),
            head_branch: r.head_branch.unwrap_or_default(),
            head_sha: r.head_sha,
            event: r.event,
            status: r.status,
            conclusion: r.conclusion.unwrap_or_default(),
            run_number: r.run_number,
            html_url: r.html_url,
            actor: r.actor.map(|a| a.login).unwrap_or_default(),
            created_at: r.created_at,
            updated_at: r.updated_at,
        })
        .collect())
}

#[derive(Deserialize)]
struct RawWorkflowJobs {
    jobs: Vec<RawWorkflowJob>,
}

#[derive(Deserialize)]
struct RawWorkflowStep {
    conclusion: Option<String>,
}

#[derive(Deserialize)]
struct RawWorkflowJob {
    id: u64,
    name: String,
    status: String,
    conclusion: Option<String>,
    html_url: Option<String>,
    started_at: Option<String>,
    completed_at: Option<String>,
    steps: Option<Vec<RawWorkflowStep>>,
}

pub async fn list_workflow_jobs(
    token: &str,
    owner: &str,
    repo: &str,
    run_id: u64,
) -> Result<Vec<WorkflowJobDto>, String> {
    let owner = validate_segment(owner, "owner")?;
    let repo = validate_segment(repo, "repo")?;
    let url = validate_api_url(&format!(
        "{API_BASE}/repos/{owner}/{repo}/actions/runs/{run_id}/jobs?per_page=50"
    ))?;
    let res = http_client()?
        .get(url)
        .headers(default_headers(token)?)
        .send()
        .await
        .map_err(|_| "Could not load workflow jobs".to_string())?;
    let raw: RawWorkflowJobs = ensure_ok(res)
        .await?
        .json()
        .await
        .map_err(|_| "Unexpected workflow jobs response".to_string())?;
    Ok(raw
        .jobs
        .into_iter()
        .map(|j| {
            let steps = j.steps.unwrap_or_default();
            let steps_total = steps.len();
            let steps_failed = steps
                .iter()
                .filter(|s| {
                    matches!(
                        s.conclusion.as_deref(),
                        Some("failure" | "timed_out" | "cancelled")
                    )
                })
                .count();
            WorkflowJobDto {
                id: j.id,
                name: j.name,
                status: j.status,
                conclusion: j.conclusion.unwrap_or_default(),
                html_url: j.html_url.unwrap_or_default(),
                started_at: j.started_at.unwrap_or_default(),
                completed_at: j.completed_at.unwrap_or_default(),
                steps_total,
                steps_failed,
            }
        })
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_host_and_maps_errors() {
        assert!(validate_api_url("https://api.github.com/user").is_ok());
        assert!(validate_api_url("http://api.github.com/user").is_err());
        assert!(validate_api_url("https://evil.example/user").is_err());

        assert!(map_error_status(401, None, "").contains("expired"));
        assert!(map_error_status(403, Some("0"), "").contains("rate limit"));
        assert!(map_error_status(404, None, "").contains("not found"));
    }
}
