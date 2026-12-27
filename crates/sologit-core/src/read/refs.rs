use gix::Repository;

use crate::error::Result;
use crate::model::{BranchInfo, RefInfo, RepoInfo, TagInfo, WorktreeInfo};

pub fn read_branches(repo: &Repository, info: &RepoInfo) -> Result<Vec<BranchInfo>> {
    let mut out = Vec::new();
    let Ok(platform) = repo.references() else {
        return Ok(out);
    };

    if let Ok(local) = platform.local_branches() {
        for item in local.flatten() {
            let Some(target) = item.target().try_id().map(|id| id.to_hex().to_string()) else {
                continue;
            };
            let full = item.name().as_bstr().to_string();
            let short = item.name().shorten().to_string();
            let is_current = !info.is_detached && !info.is_empty && short == info.head_name;
            out.push(BranchInfo {
                name: short,
                full_name: full,
                target_id: target,
                is_remote: false,
                is_current,
            });
        }
    }

    if let Ok(remote) = platform.remote_branches() {
        for item in remote.flatten() {
            // Skip symbolic refs such as `refs/remotes/origin/HEAD -> origin/main`.
            let Some(target) = item.target().try_id().map(|id| id.to_hex().to_string()) else {
                continue;
            };
            let full = item.name().as_bstr().to_string();
            let short = item.name().shorten().to_string();
            out.push(BranchInfo {
                name: short,
                full_name: full,
                target_id: target,
                is_remote: true,
                is_current: false,
            });
        }
    }

    out.sort_by(|a, b| {
        b.is_current
            .cmp(&a.is_current)
            .then_with(|| a.is_remote.cmp(&b.is_remote))
            .then_with(|| a.name.cmp(&b.name))
    });
    Ok(out)
}

pub fn read_tags(repo: &Repository) -> Result<Vec<TagInfo>> {
    let mut out = Vec::new();
    let Ok(platform) = repo.references() else {
        return Ok(out);
    };
    if let Ok(tags) = platform.tags() {
        for item in tags.flatten() {
            let Some(target_id) = item.target().try_id().map(|id| id.to_hex().to_string()) else {
                continue;
            };
            out.push(TagInfo {
                name: item.name().shorten().to_string(),
                target_id,
            });
        }
    }
    out.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(out)
}

pub fn read_worktrees(repo: &Repository) -> Result<Vec<WorktreeInfo>> {
    let mut out = Vec::new();

    // Main worktree
    let main_workdir = repo
        .main_repo()
        .ok()
        .and_then(|m| m.workdir().map(|w| w.to_path_buf()))
        .or_else(|| repo.workdir().map(|w| w.to_path_buf()));

    if let Some(main_path) = main_workdir {
        let main_repo = gix::discover(&main_path).ok();
        let (branch, head_id, is_detached) = main_repo
            .as_ref()
            .and_then(|r| r.head().ok())
            .map(|h| {
                let detached = h.is_detached();
                let id = h.id().map(|x| x.to_hex().to_string());
                let br = if detached {
                    None
                } else {
                    h.referent_name().map(|n| n.shorten().to_string())
                };
                (br, id, detached)
            })
            .unwrap_or((None, None, false));

        out.push(WorktreeInfo {
            path: main_path.to_string_lossy().to_string(),
            branch,
            head_id,
            is_main: true,
            is_bare: repo.is_bare(),
            is_detached,
        });
    }

    // Linked worktrees
    if let Ok(proxies) = repo.worktrees() {
        for proxy in proxies {
            let Ok(base) = proxy.base() else {
                continue;
            };
            let (branch, head_id, is_detached) = proxy
                .into_repo_with_possibly_inaccessible_worktree()
                .ok()
                .and_then(|r| {
                    let h = r.head().ok()?;
                    let detached = h.is_detached();
                    let id = h.id().map(|x| x.to_hex().to_string());
                    let br = if detached {
                        None
                    } else {
                        h.referent_name().map(|n| n.shorten().to_string())
                    };
                    Some((br, id, detached))
                })
                .unwrap_or((None, None, false));

            out.push(WorktreeInfo {
                path: base.to_string_lossy().to_string(),
                branch,
                head_id,
                is_main: false,
                is_bare: false,
                is_detached,
            });
        }
    }

    Ok(out)
}

pub fn read_refs(repo: &Repository) -> Result<Vec<RefInfo>> {
    let mut out = Vec::new();
    let Ok(platform) = repo.references() else {
        return Ok(out);
    };
    if let Ok(all) = platform.all() {
        for item in all.flatten() {
            let Some(target_id) = item.target().try_id().map(|id| id.to_hex().to_string()) else {
                continue;
            };
            let full = item.name().as_bstr().to_string();
            let short = item.name().shorten().to_string();
            let kind = if full.starts_with("refs/heads/") {
                "branch"
            } else if full.starts_with("refs/remotes/") {
                "remote"
            } else if full.starts_with("refs/tags/") {
                "tag"
            } else if full == "refs/stash" {
                "stash"
            } else {
                "other"
            };
            out.push(RefInfo {
                full_name: full,
                short_name: short,
                target_id,
                kind: kind.to_string(),
            });
        }
    }
    out.sort_by(|a, b| a.full_name.cmp(&b.full_name));
    Ok(out)
}
