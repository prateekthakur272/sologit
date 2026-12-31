use std::path::Path;

use gix::Repository;
use serde::{Deserialize, Serialize};

use crate::cli::run_git;

/// Parsed GitHub repository metadata from a local Git remote URL.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct GitRemoteInfo {
    pub name: String,
    pub raw_url: String,
    pub host: String,
    pub owner: String,
    pub repo: String,
    pub web_url: String,
}

fn clean_repo_segment(raw: &str) -> Option<String> {
    let trimmed = raw.trim().trim_end_matches('/');
    let stripped = trimmed.strip_suffix(".git").unwrap_or(trimmed);
    if stripped.is_empty() || stripped.contains('/') || stripped.contains('\\') {
        return None;
    }
    Some(stripped.to_string())
}

fn parse_owner_repo(path: &str) -> Option<(String, String)> {
    let trimmed = path.trim().trim_start_matches('/').trim_end_matches('/');
    let mut parts = trimmed.split('/');
    let owner = parts.next()?.trim();
    let repo = parts.next()?.trim();
    if parts.next().is_some() || owner.is_empty() || repo.is_empty() {
        return None;
    }
    let repo_clean = clean_repo_segment(repo)?;
    Some((owner.to_string(), repo_clean))
}

/// Parses HTTPS, `ssh://`, and SCP-style GitHub remote URLs (`github.com` only).
pub fn parse_github_remote_url(name: &str, raw_url: &str) -> Option<GitRemoteInfo> {
    let url = raw_url.trim();
    if url.is_empty() {
        return None;
    }

    let (host, path) = if let Some(rest) = url
        .strip_prefix("https://")
        .or_else(|| url.strip_prefix("http://"))
    {
        let (authority, path) = rest.split_once('/')?;
        let host_port = authority.rsplit_once('@').map_or(authority, |(_, h)| h);
        let host = host_port.split(':').next()?;
        (host, path)
    } else if let Some(rest) = url
        .strip_prefix("ssh://")
        .or_else(|| url.strip_prefix("git://"))
    {
        let (authority, path) = rest.split_once('/')?;
        let host_port = authority.rsplit_once('@').map_or(authority, |(_, h)| h);
        let host = host_port.split(':').next()?;
        (host, path)
    } else if let Some((authority, path)) = url.split_once(':') {
        // SCP-like syntax: git@github.com:owner/repo.git
        if authority.contains('/') || authority.contains('\\') {
            return None;
        }
        let host = authority.rsplit_once('@').map_or(authority, |(_, h)| h);
        (host, path)
    } else {
        return None;
    };

    if !host.eq_ignore_ascii_case("github.com") {
        return None;
    }

    let (owner, repo) = parse_owner_repo(path)?;
    let web_url = format!("https://github.com/{owner}/{repo}");
    Some(GitRemoteInfo {
        name: name.to_string(),
        raw_url: url.to_string(),
        host: "github.com".to_string(),
        owner,
        repo,
        web_url,
    })
}

/// Detects the primary GitHub remote for a repository (`origin`, then `upstream`, then first match).
pub async fn detect_github_remote(workdir: &Path) -> Option<GitRemoteInfo> {
    let out = run_git(workdir, &["remote", "-v"]).await.ok()?;
    let stdout = String::from_utf8_lossy(&out.stdout);
    let mut parsed: Vec<GitRemoteInfo> = Vec::new();
    for line in stdout.lines() {
        let mut fields = line.split_whitespace();
        let (Some(name), Some(url)) = (fields.next(), fields.next()) else {
            continue;
        };
        if parsed.iter().any(|r| r.name == name) {
            continue;
        }
        if let Some(info) = parse_github_remote_url(name, url) {
            parsed.push(info);
        }
    }
    parsed
        .iter()
        .find(|r| r.name == "origin")
        .or_else(|| parsed.iter().find(|r| r.name == "upstream"))
        .or_else(|| parsed.first())
        .cloned()
}

/// Reads remote names directly via `gix` (sync helper for tests/callers that already hold a `Repository`).
pub fn read_remote_names(repo: &Repository) -> Vec<String> {
    repo.remote_names()
        .into_iter()
        .map(|n| n.to_string())
        .collect()
}
