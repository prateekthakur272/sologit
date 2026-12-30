use std::collections::{BinaryHeap, HashMap, HashSet};
use std::path::Path;

use chrono::{DateTime, Utc};
use gix::ObjectId;

use crate::error::Result;
use crate::model::{CommitGraphPage, CommitSummary, GraphEdge, GraphRow};
use crate::read::repo::open_gix_repo;

/// Formats a Unix timestamp as a concise relative string (e.g. `5m ago`, `3d ago`).
pub fn format_relative_time(timestamp_secs: i64) -> String {
    let now = Utc::now().timestamp();
    let diff = (now - timestamp_secs).max(0);
    if diff < 60 {
        format!("{diff}s ago")
    } else if diff < 3600 {
        format!("{}m ago", diff / 60)
    } else if diff < 86_400 {
        format!("{}h ago", diff / 3600)
    } else if diff < 86_400 * 30 {
        format!("{}d ago", diff / 86_400)
    } else if diff < 86_400 * 365 {
        format!("{}mo ago", diff / (86_400 * 30))
    } else {
        DateTime::from_timestamp(timestamp_secs, 0)
            .map(|dt| dt.format("%Y-%m-%d").to_string())
            .unwrap_or_else(|| format!("{}y ago", diff / (86_400 * 365)))
    }
}

/// Loads commits across all refs + HEAD in reverse chronological order and computes
/// deterministic graph lane & edge geometry in Rust.
pub fn load_commit_graph(path: &Path, max_count: u32, skip: u32) -> Result<CommitGraphPage> {
    let repo = open_gix_repo(path)?;

    // Map commit id -> decorated short ref names.
    let mut ref_labels: HashMap<String, Vec<String>> = HashMap::new();
    let mut tips: HashSet<ObjectId> = HashSet::new();

    if let Ok(head) = repo.head()
        && let Some(id) = head.id()
    {
        let oid = id.detach();
        tips.insert(oid);
        let label = if head.is_detached() {
            "HEAD".to_string()
        } else {
            head.referent_name()
                .map(|n| format!("HEAD -> {}", n.shorten()))
                .unwrap_or_else(|| "HEAD".to_string())
        };
        ref_labels
            .entry(oid.to_hex().to_string())
            .or_default()
            .push(label);
    }

    if let Ok(platform) = repo.references()
        && let Ok(all) = platform.all()
    {
        for r in all.flatten() {
            let full = r.name().as_bstr().to_string();
            if full == "refs/stash" {
                continue;
            }
            let Some(id) = r.target().try_id().map(|oid| oid.to_owned()) else {
                continue;
            };
            tips.insert(id);
            let short = r.name().shorten().to_string();
            let entry = ref_labels.entry(id.to_hex().to_string()).or_default();
            if !entry
                .iter()
                .any(|x| x == &short || x == &format!("HEAD -> {short}"))
            {
                entry.push(short);
            }
        }
    }

    if tips.is_empty() {
        return Ok(CommitGraphPage {
            rows: Vec::new(),
            max_lanes: 0,
            has_more: false,
        });
    }

    // Priority queue ordered by commit timestamp (newest first), tie-broken by oid hex.
    #[derive(Eq, PartialEq)]
    struct QueueItem {
        time: i64,
        id: ObjectId,
    }
    impl Ord for QueueItem {
        fn cmp(&self, other: &Self) -> std::cmp::Ordering {
            self.time
                .cmp(&other.time)
                .then_with(|| self.id.as_bytes().cmp(other.id.as_bytes()))
        }
    }
    impl PartialOrd for QueueItem {
        fn partial_cmp(&self, other: &Self) -> Option<std::cmp::Ordering> {
            Some(self.cmp(other))
        }
    }

    let mut heap = BinaryHeap::new();
    let mut seen: HashSet<ObjectId> = HashSet::new();
    for tip in tips {
        if let Ok(commit) = repo.find_commit(tip) {
            let time = commit.time().map(|t| t.seconds).unwrap_or(0);
            if seen.insert(tip) {
                heap.push(QueueItem { time, id: tip });
            }
        }
    }

    let target_len = (skip as usize)
        .saturating_add(max_count as usize)
        .saturating_add(1);
    let mut commits: Vec<CommitSummary> = Vec::new();

    while let Some(item) = heap.pop() {
        if commits.len() >= target_len {
            break;
        }
        let Ok(commit) = repo.find_commit(item.id) else {
            continue;
        };
        let id_hex = item.id.to_hex().to_string();
        let short_id = id_hex[..id_hex.len().min(7)].to_string();
        let message = commit
            .message_raw()
            .map(|m| m.to_string())
            .unwrap_or_default();
        let (subject, body) = match message.split_once('\n') {
            Some((s, b)) => (s.trim().to_string(), b.trim().to_string()),
            None => (message.trim().to_string(), String::new()),
        };
        let author = commit.author().ok();
        let author_name = author
            .as_ref()
            .map(|a| a.name.to_string())
            .unwrap_or_default();
        let author_email = author
            .as_ref()
            .map(|a| a.email.to_string())
            .unwrap_or_default();
        let timestamp_secs = commit.time().map(|t| t.seconds).unwrap_or(0);
        let parent_oids: Vec<ObjectId> = commit.parent_ids().map(|p| p.detach()).collect();
        let parent_ids: Vec<String> = parent_oids.iter().map(|p| p.to_hex().to_string()).collect();

        for poid in parent_oids {
            if seen.insert(poid)
                && let Ok(pc) = repo.find_commit(poid)
            {
                let pt = pc.time().map(|t| t.seconds).unwrap_or(0);
                heap.push(QueueItem { time: pt, id: poid });
            }
        }

        let refs = ref_labels.remove(&id_hex).unwrap_or_default();
        commits.push(CommitSummary {
            id: id_hex,
            short_id,
            subject,
            body,
            author_name,
            author_email,
            timestamp_secs,
            relative_time: format_relative_time(timestamp_secs),
            parent_ids,
            refs,
        });
    }

    let has_more = commits.len() > (skip as usize).saturating_add(max_count as usize);
    let page_rows = compute_lane_layout(&commits);
    let rows = page_rows
        .into_iter()
        .skip(skip as usize)
        .take(max_count as usize)
        .collect::<Vec<_>>();
    let max_lanes = rows.iter().map(|r| r.active_lanes).max().unwrap_or(0);

    Ok(CommitGraphPage {
        rows,
        max_lanes,
        has_more,
    })
}

/// Pure, deterministic lane-assignment algorithm.
/// Handles linear history, standard 2-parent merges, octopus merges (3+ parents), and multiple roots.
pub fn compute_lane_layout(commits: &[CommitSummary]) -> Vec<GraphRow> {
    #[derive(Clone)]
    struct ActiveLane {
        commit_id: String,
        color_index: u32,
    }

    let mut active: Vec<Option<ActiveLane>> = Vec::new();
    let mut next_color: u32 = 0;
    let mut rows = Vec::with_capacity(commits.len());

    let alloc_lane = |lanes: &mut Vec<Option<ActiveLane>>, cid: String, color: u32| -> usize {
        if let Some(idx) = lanes.iter().position(|l| l.is_none()) {
            lanes[idx] = Some(ActiveLane {
                commit_id: cid,
                color_index: color,
            });
            idx
        } else {
            lanes.push(Some(ActiveLane {
                commit_id: cid,
                color_index: color,
            }));
            lanes.len() - 1
        }
    };

    for commit in commits {
        let mut edges = Vec::new();

        // Find all active lanes currently pointing to this commit.
        let matching_lanes: Vec<usize> = active
            .iter()
            .enumerate()
            .filter_map(|(i, slot)| {
                slot.as_ref()
                    .and_then(|l| (l.commit_id == commit.id).then_some(i))
            })
            .collect();

        let (lane, color_index) = if let Some(&first) = matching_lanes.first() {
            let color = active[first].as_ref().map(|l| l.color_index).unwrap_or(0);
            (first, color)
        } else {
            let color = next_color;
            next_color = next_color.wrapping_add(1);
            let idx = alloc_lane(&mut active, commit.id.clone(), color);
            (idx, color)
        };

        // Incoming edges for converging lanes (when multiple branches pointed to this commit).
        for &m in &matching_lanes {
            let c = active[m]
                .as_ref()
                .map(|l| l.color_index)
                .unwrap_or(color_index);
            if m == lane {
                edges.push(GraphEdge {
                    from_lane: m as u32,
                    to_lane: lane as u32,
                    color_index: c,
                    is_pass_through: false,
                    is_outgoing: false,
                    is_incoming: true,
                });
            } else {
                edges.push(GraphEdge {
                    from_lane: m as u32,
                    to_lane: lane as u32,
                    color_index: c,
                    is_pass_through: false,
                    is_outgoing: false,
                    is_incoming: true,
                });
                active[m] = None;
            }
        }

        // Pass-through edges for every other occupied lane.
        for (i, slot) in active.iter().enumerate() {
            if let Some(l) = slot
                && i != lane
                && l.commit_id != commit.id
            {
                edges.push(GraphEdge {
                    from_lane: i as u32,
                    to_lane: i as u32,
                    color_index: l.color_index,
                    is_pass_through: true,
                    is_outgoing: false,
                    is_incoming: false,
                });
            }
        }

        // Replace current lane with first parent (or free it for a root commit).
        if let Some(first_parent) = commit.parent_ids.first() {
            active[lane] = Some(ActiveLane {
                commit_id: first_parent.clone(),
                color_index,
            });
            edges.push(GraphEdge {
                from_lane: lane as u32,
                to_lane: lane as u32,
                color_index,
                is_pass_through: false,
                is_outgoing: true,
                is_incoming: false,
            });

            // Additional parents (standard merges & octopus merges).
            for extra_parent in commit.parent_ids.iter().skip(1) {
                let target_lane = if let Some(existing) = active
                    .iter()
                    .position(|slot| slot.as_ref().is_some_and(|l| l.commit_id == *extra_parent))
                {
                    let c = active[existing]
                        .as_ref()
                        .map(|l| l.color_index)
                        .unwrap_or(next_color);
                    edges.push(GraphEdge {
                        from_lane: lane as u32,
                        to_lane: existing as u32,
                        color_index: c,
                        is_pass_through: false,
                        is_outgoing: true,
                        is_incoming: false,
                    });
                    existing
                } else {
                    let c = next_color;
                    next_color = next_color.wrapping_add(1);
                    let idx = alloc_lane(&mut active, extra_parent.clone(), c);
                    edges.push(GraphEdge {
                        from_lane: lane as u32,
                        to_lane: idx as u32,
                        color_index: c,
                        is_pass_through: false,
                        is_outgoing: true,
                        is_incoming: false,
                    });
                    idx
                };
                let _ = target_lane;
            }
        } else {
            // Root commit: terminate this lane.
            active[lane] = None;
        }

        // Trim trailing empty slots so active_lanes stays compact.
        while active.last().is_some_and(|s| s.is_none()) {
            active.pop();
        }

        let active_lanes = (active.len().max(lane + 1)) as u32;
        rows.push(GraphRow {
            commit: commit.clone(),
            lane: lane as u32,
            color_index,
            active_lanes,
            edges,
        });
    }

    rows
}
