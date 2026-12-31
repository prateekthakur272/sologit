use std::fs;
use std::path::Path;
use std::process::Command;

use sologit_core::model::{CommitSummary, DiffLineKind, FileStatusKind};
use sologit_core::read::blame::load_file_blame;
use sologit_core::read::conflicts::{
    apply_conflict_strategy, auto_resolve_conflicts, load_conflicted_files, parse_conflict_blocks,
};
use sologit_core::read::diff::{load_file_diff, parse_unified_diff};
use sologit_core::read::graph::{compute_lane_layout, load_commit_graph};
use sologit_core::read::reflog::{load_reflog, time_travel_to};
use sologit_core::read::remote_info::parse_github_remote_url;
use sologit_core::read::repo::read_repo_snapshot;
use sologit_core::read::signatures::load_commit_signature;
use sologit_core::read::status::{load_status, parse_porcelain_v2_z};
use sologit_core::write::branch::{create_branch, delete_branch, switch_branch};
use sologit_core::write::identity::{
    apply_repo_identity, clear_repo_identity, expand_home_path, read_repo_identity,
};
use sologit_core::write::index::{commit_changes, discard_file, stage_file, unstage_file};
use sologit_core::write::stash::{apply_stash, drop_stash, list_stashes, pop_stash, push_stash};
use tempfile::TempDir;

fn git(dir: &Path, args: &[&str]) -> String {
    let out = Command::new("git")
        .args(args)
        .current_dir(dir)
        .env("GIT_AUTHOR_NAME", "Test User")
        .env("GIT_AUTHOR_EMAIL", "test@example.com")
        .env("GIT_COMMITTER_NAME", "Test User")
        .env("GIT_COMMITTER_EMAIL", "test@example.com")
        .output()
        .expect("git must run");
    assert!(
        out.status.success(),
        "git {:?} failed: {}",
        args,
        String::from_utf8_lossy(&out.stderr)
    );
    String::from_utf8_lossy(&out.stdout).trim().to_string()
}

fn init_repo() -> TempDir {
    let dir = TempDir::new().expect("tempdir");
    git(dir.path(), &["init", "-b", "main"]);
    git(dir.path(), &["config", "user.name", "Test User"]);
    git(dir.path(), &["config", "user.email", "test@example.com"]);
    dir
}

#[test]
fn parses_porcelain_v2_z_status() {
    let raw = b"# branch.head main\0\
1 M. N... 100644 100644 100644 aaa bbb staged.txt\0\
1 .M N... 100644 100644 100644 aaa bbb unstaged.txt\0\
1 MM N... 100644 100644 100644 aaa bbb both.txt\0\
2 R. N... 100644 100644 100644 aaa bbb R100 new name.txt\0old name.txt\0\
? untracked file.txt\0";

    let entries = parse_porcelain_v2_z(raw);
    assert_eq!(entries.len(), 5);

    assert_eq!(entries[0].path, "staged.txt");
    assert_eq!(entries[0].staged_status, Some(FileStatusKind::Modified));
    assert_eq!(entries[0].unstaged_status, None);

    assert_eq!(entries[1].path, "unstaged.txt");
    assert_eq!(entries[1].staged_status, None);
    assert_eq!(entries[1].unstaged_status, Some(FileStatusKind::Modified));

    assert_eq!(entries[2].path, "both.txt");
    assert_eq!(entries[2].staged_status, Some(FileStatusKind::Modified));
    assert_eq!(entries[2].unstaged_status, Some(FileStatusKind::Modified));

    assert_eq!(entries[3].path, "new name.txt");
    assert_eq!(entries[3].old_path.as_deref(), Some("old name.txt"));
    assert_eq!(entries[3].staged_status, Some(FileStatusKind::Renamed));

    assert_eq!(entries[4].path, "untracked file.txt");
    assert_eq!(entries[4].unstaged_status, Some(FileStatusKind::Untracked));
}

#[test]
fn empty_repo_and_detached_head() {
    let dir = init_repo();
    let snap = read_repo_snapshot(dir.path(), 0, 0, 0, 0).expect("open empty repo");
    assert!(snap.info.is_empty);
    assert!(!snap.info.is_detached);

    let graph = load_commit_graph(dir.path(), 100, 0).expect("graph on empty repo");
    assert!(graph.rows.is_empty());

    // Make initial commit and detach HEAD
    fs::write(dir.path().join("README.md"), "hello\n").unwrap();
    git(dir.path(), &["add", "README.md"]);
    git(dir.path(), &["commit", "-m", "initial"]);
    let sha = git(dir.path(), &["rev-parse", "HEAD"]);
    git(dir.path(), &["checkout", "--detach", &sha]);

    let snap2 = read_repo_snapshot(dir.path(), 0, 0, 0, 0).expect("open detached repo");
    assert!(!snap2.info.is_empty);
    assert!(snap2.info.is_detached);
    assert_eq!(snap2.info.head_commit.as_deref(), Some(sha.as_str()));
}

#[test]
fn commit_graph_lane_layout_linear_merge_octopus_multi_root() {
    let mk = |id: &str, parents: &[&str]| CommitSummary {
        id: id.to_string(),
        short_id: id[..id.len().min(7)].to_string(),
        subject: format!("commit {id}"),
        body: String::new(),
        author_name: "A".to_string(),
        author_email: "a@b.c".to_string(),
        timestamp_secs: 0,
        relative_time: "0s ago".to_string(),
        parent_ids: parents.iter().map(|s| s.to_string()).collect(),
        refs: Vec::new(),
    };

    // Linear: c3 -> c2 -> c1
    let linear = compute_lane_layout(&[mk("c3", &["c2"]), mk("c2", &["c1"]), mk("c1", &[])]);
    assert_eq!(linear.len(), 3);
    assert!(linear.iter().all(|r| r.lane == 0));

    // Standard merge: m -> [a, b], a -> r, b -> r, r -> []
    let merge = compute_lane_layout(&[
        mk("m", &["a", "b"]),
        mk("a", &["r"]),
        mk("b", &["r"]),
        mk("r", &[]),
    ]);
    assert_eq!(merge[0].lane, 0);
    assert_eq!(merge[2].lane, 1);
    assert!(
        merge[0]
            .edges
            .iter()
            .any(|e| e.is_outgoing && e.to_lane == 1)
    );

    // Octopus merge: o -> [p1, p2, p3]
    let octopus = compute_lane_layout(&[
        mk("o", &["p1", "p2", "p3"]),
        mk("p1", &["base"]),
        mk("p2", &["base"]),
        mk("p3", &["base"]),
        mk("base", &[]),
    ]);
    assert_eq!(octopus[0].edges.iter().filter(|e| e.is_outgoing).count(), 3);
    assert!(octopus[0].active_lanes >= 3);

    // Multiple roots: r2 -> [], r1 -> []
    let roots = compute_lane_layout(&[mk("r2", &[]), mk("r1", &[])]);
    assert_eq!(roots.len(), 2);
    assert_eq!(roots[0].lane, 0);
    assert_eq!(roots[1].lane, 0);
}

#[test]
fn parses_unified_diff_and_edge_cases() {
    let sample = concat!(
        "diff --git a/foo.rs b/foo.rs\n",
        "--- a/foo.rs\n",
        "+++ b/foo.rs\n",
        "@@ -1,3 +1,4 @@\n",
        " line1\n",
        "-old\n",
        "+new1\n",
        "+new2\n",
        " line3\n",
    )
    .as_bytes();
    let res = parse_unified_diff("foo.rs", sample);
    assert!(!res.is_binary);
    assert!(!res.is_too_large);
    assert_eq!(res.additions, 2);
    assert_eq!(res.deletions, 1);
    assert_eq!(res.hunks.len(), 1);
    assert_eq!(res.hunks[0].lines.len(), 5);
    assert_eq!(res.hunks[0].lines[1].kind, DiffLineKind::Deleted);
    assert_eq!(res.hunks[0].lines[2].kind, DiffLineKind::Added);

    let bin = parse_unified_diff("img.png", b"Binary files a/img.png and b/img.png differ\n");
    assert!(bin.is_binary);

    let huge = vec![b'a'; 1_100_000];
    let big = parse_unified_diff("huge.log", &huge);
    assert!(big.is_too_large);
}

#[tokio::test]
async fn hostile_filenames_stage_unstage_commit_amend_and_diff() {
    let dir = init_repo();
    let hostile = ["-rf", "file with spaces.txt", "quote'name.txt"];
    for name in hostile {
        fs::write(dir.path().join(name), format!("content of {name}\n")).unwrap();
    }

    let status = load_status(dir.path()).await.expect("status");
    assert_eq!(status.len(), 3);

    for name in hostile {
        stage_file(dir.path(), name).await.expect("stage hostile");
    }
    let staged = load_status(dir.path()).await.expect("status staged");
    assert!(staged.iter().all(|e| e.is_staged()));

    let diff = load_file_diff(dir.path(), "-rf", true)
        .await
        .expect("diff -rf");
    assert_eq!(diff.additions, 1);

    unstage_file(dir.path(), "-rf").await.expect("unstage -rf");
    let after_unstage = load_status(dir.path()).await.expect("status after unstage");
    let rf_entry = after_unstage.iter().find(|e| e.path == "-rf").unwrap();
    assert!(!rf_entry.is_staged());

    let c1 = commit_changes(dir.path(), "Add files", "Body line", false)
        .await
        .expect("commit");
    assert_eq!(c1.summary, "Add files");

    let c2 = commit_changes(dir.path(), "Amend files", "", true)
        .await
        .expect("amend");
    assert_ne!(c1.commit_id, c2.commit_id);
    assert_eq!(c2.summary, "Amend files");
}

#[tokio::test]
async fn branch_stash_and_discard_roundtrip() {
    let dir = init_repo();
    fs::write(dir.path().join("app.txt"), "v1\n").unwrap();
    stage_file(dir.path(), "app.txt").await.unwrap();
    commit_changes(dir.path(), "initial", "", false)
        .await
        .unwrap();

    // Branch create / switch / delete
    create_branch(dir.path(), "feature/ui", None, true)
        .await
        .expect("create & switch branch");
    let snap = read_repo_snapshot(dir.path(), 0, 0, 0, 0).unwrap();
    assert_eq!(snap.info.head_name, "feature/ui");

    switch_branch(dir.path(), "main")
        .await
        .expect("switch main");
    delete_branch(dir.path(), "feature/ui", false)
        .await
        .expect("delete branch");
    let snap2 = read_repo_snapshot(dir.path(), 0, 0, 0, 0).unwrap();
    assert!(!snap2.branches.iter().any(|b| b.name == "feature/ui"));

    // Stash push / list / apply / drop / pop
    fs::write(dir.path().join("app.txt"), "v2-wip\n").unwrap();
    fs::write(dir.path().join("scratch.txt"), "temp\n").unwrap();
    push_stash(dir.path(), Some("wip changes"), true)
        .await
        .expect("push stash");
    assert!(load_status(dir.path()).await.unwrap().is_empty());

    let stashes = list_stashes(dir.path()).await.expect("list stashes");
    assert_eq!(stashes.len(), 1);
    assert!(stashes[0].message.contains("wip changes"));

    apply_stash(dir.path(), &stashes[0].reference)
        .await
        .expect("apply stash");
    assert_eq!(
        fs::read_to_string(dir.path().join("app.txt")).unwrap(),
        "v2-wip\n"
    );

    // Discard tracked + untracked changes
    discard_file(dir.path(), "app.txt", false)
        .await
        .expect("discard tracked");
    discard_file(dir.path(), "scratch.txt", true)
        .await
        .expect("discard untracked");
    assert!(load_status(dir.path()).await.unwrap().is_empty());

    // Pop stash and verify stack is empty
    pop_stash(dir.path(), "stash@{0}").await.expect("pop stash");
    assert!(list_stashes(dir.path()).await.unwrap().is_empty());
    assert_eq!(
        fs::read_to_string(dir.path().join("app.txt")).unwrap(),
        "v2-wip\n"
    );

    // Push & drop
    push_stash(dir.path(), Some("to drop"), true).await.unwrap();
    drop_stash(dir.path(), "stash@{0}")
        .await
        .expect("drop stash");
    assert!(list_stashes(dir.path()).await.unwrap().is_empty());
}

#[tokio::test]
async fn conflict_parser_auto_resolver_blame_and_signatures() {
    // Pure conflict block parser + strategies
    let text = concat!(
        "header\n",
        "<<<<<<< HEAD\n",
        "ours line\n",
        "=======\n",
        "theirs line\n",
        ">>>>>>> feature\n",
        "footer\n",
    );
    let blocks = parse_conflict_blocks(text);
    assert_eq!(blocks.len(), 1);
    assert_eq!(blocks[0].ours, "ours line");
    assert_eq!(blocks[0].theirs, "theirs line");

    let (ours_txt, res, rem) = apply_conflict_strategy(text, "ours");
    assert_eq!((res, rem), (1, 0));
    assert!(ours_txt.contains("ours line") && !ours_txt.contains("theirs line"));

    let (both_txt, res2, rem2) = apply_conflict_strategy(text, "both_ours_first");
    assert_eq!((res2, rem2), (1, 0));
    assert!(both_txt.contains("ours line\ntheirs line"));

    // Smart strategy resolves identical conflict cleanly
    let same = "<<<<<<< HEAD\nsame\n=======\nsame\n>>>>>>> feat\n";
    let (smart_txt, sr, srem) = apply_conflict_strategy(same, "smart");
    assert_eq!((sr, srem), (1, 0));
    assert_eq!(smart_txt, "same\n");

    // Smart strategy leaves ambiguous conflict for user
    let (_, _, amb_rem) = apply_conflict_strategy(text, "smart");
    assert_eq!(amb_rem, 1);

    // Real git merge conflict -> auto_resolve_conflicts
    let dir = init_repo();
    fs::write(dir.path().join("notes.txt"), "base\n").unwrap();
    stage_file(dir.path(), "notes.txt").await.unwrap();
    commit_changes(dir.path(), "base", "", false).await.unwrap();

    create_branch(dir.path(), "feat", None, true).await.unwrap();
    fs::write(dir.path().join("notes.txt"), "from feat\n").unwrap();
    stage_file(dir.path(), "notes.txt").await.unwrap();
    commit_changes(dir.path(), "feat edit", "", false)
        .await
        .unwrap();

    switch_branch(dir.path(), "main").await.unwrap();
    fs::write(dir.path().join("notes.txt"), "from main\n").unwrap();
    stage_file(dir.path(), "notes.txt").await.unwrap();
    let main_commit = commit_changes(dir.path(), "main edit", "", false)
        .await
        .unwrap();

    // Trigger conflict
    let merge_out = Command::new("git")
        .args(["merge", "feat"])
        .current_dir(dir.path())
        .output()
        .unwrap();
    assert!(!merge_out.status.success());

    let conflicted = load_conflicted_files(dir.path()).await.unwrap();
    assert_eq!(conflicted, vec!["notes.txt"]);

    let report = auto_resolve_conflicts(dir.path(), "theirs").await.unwrap();
    assert_eq!(report.resolved_files, vec!["notes.txt"]);
    assert!(report.remaining_files.is_empty());
    assert_eq!(
        fs::read_to_string(dir.path().join("notes.txt")).unwrap(),
        "from feat\n"
    );

    // Blame & signature check
    let blame = load_file_blame(dir.path(), "notes.txt").await.unwrap();
    assert!(!blame.is_empty());

    let sig = load_commit_signature(dir.path(), &main_commit.commit_id)
        .await
        .unwrap();
    assert_eq!(sig.status, "Unsigned");
}

#[tokio::test]
async fn reflog_and_time_travel_roundtrip() {
    let dir = init_repo();
    fs::write(dir.path().join("f.txt"), "v1\n").unwrap();
    stage_file(dir.path(), "f.txt").await.unwrap();
    let c1 = commit_changes(dir.path(), "commit 1", "", false)
        .await
        .unwrap();

    fs::write(dir.path().join("f.txt"), "v2\n").unwrap();
    stage_file(dir.path(), "f.txt").await.unwrap();
    let c2 = commit_changes(dir.path(), "commit 2", "", false)
        .await
        .unwrap();

    let entries = load_reflog(dir.path(), 50).await.expect("reflog");
    assert!(entries.len() >= 2);
    assert_eq!(entries[0].commit_id, c2.commit_id);
    assert_eq!(entries[1].commit_id, c1.commit_id);

    // Time-travel soft back to c1 (keeps v2 staged)
    time_travel_to(dir.path(), &c1.commit_id, "soft")
        .await
        .expect("soft reset");
    let snap = read_repo_snapshot(dir.path(), 0, 0, 0, 0).unwrap();
    assert_eq!(
        snap.info.head_commit.as_deref(),
        Some(c1.commit_id.as_str())
    );

    // Time-travel forward via reflog entry c2 using keep
    time_travel_to(dir.path(), &c2.commit_id, "keep")
        .await
        .expect("keep reset to c2");
    let snap2 = read_repo_snapshot(dir.path(), 0, 0, 0, 0).unwrap();
    assert_eq!(
        snap2.info.head_commit.as_deref(),
        Some(c2.commit_id.as_str())
    );

    // Inspect detached at c1
    time_travel_to(dir.path(), &c1.commit_id, "detach")
        .await
        .expect("detach at c1");
    let snap3 = read_repo_snapshot(dir.path(), 0, 0, 0, 0).unwrap();
    assert!(snap3.info.is_detached);
}

#[tokio::test]
async fn repo_identity_local_only_roundtrip() {
    let dir = init_repo();
    apply_repo_identity(
        dir.path(),
        "Work User",
        "work@company.com",
        Some("/Users/me/.ssh/id_ed25519_work"),
        Some("ABCDEF123456"),
        Some("openpgp"),
    )
    .await
    .expect("apply work identity");

    let id = read_repo_identity(dir.path()).await.expect("read identity");
    assert_eq!(id.name, "Work User");
    assert_eq!(id.email, "work@company.com");
    assert!(id.ssh_command.contains("id_ed25519_work"));
    assert!(id.ssh_command.contains("IdentitiesOnly=yes"));
    assert_eq!(id.signing_key, "ABCDEF123456");
    assert_eq!(id.gpg_format, "openpgp");
    assert!(id.gpg_sign);
    assert!(id.is_local);

    // Switching to profile without SSH or signing key unsets local overrides
    apply_repo_identity(dir.path(), "Personal", "me@home.dev", None, None, None)
        .await
        .expect("apply personal identity");
    let id2 = read_repo_identity(dir.path())
        .await
        .expect("read identity 2");
    assert_eq!(id2.name, "Personal");
    assert_eq!(id2.email, "me@home.dev");
    assert_eq!(id2.signing_key, "");
    assert!(!id2.gpg_sign);
    assert!(id2.is_local);

    // Reject invalid email
    let err = apply_repo_identity(dir.path(), "Bad", "not-an-email", None, None, None).await;
    assert!(err.is_err());

    // Clear local overrides
    clear_repo_identity(dir.path())
        .await
        .expect("clear identity");
    let id3 = read_repo_identity(dir.path())
        .await
        .expect("read identity 3");
    assert!(!id3.is_local);

    // Tilde expansion works when HOME is set
    let expanded = expand_home_path("~/.ssh/id_ed25519");
    assert!(!expanded.starts_with('~') || std::env::var_os("HOME").is_none());
}

#[test]
fn parses_github_remote_urls() {
    let https = parse_github_remote_url("origin", "https://github.com/octocat/hello-world.git")
        .expect("https");
    assert_eq!(https.owner, "octocat");
    assert_eq!(https.repo, "hello-world");
    assert_eq!(https.web_url, "https://github.com/octocat/hello-world");

    let scp = parse_github_remote_url("origin", "git@github.com:Acme/SoloGit.git").expect("scp");
    assert_eq!(scp.owner, "Acme");
    assert_eq!(scp.repo, "SoloGit");

    let ssh = parse_github_remote_url("upstream", "ssh://git@github.com:22/org/repo").expect("ssh");
    assert_eq!(ssh.name, "upstream");
    assert_eq!(ssh.owner, "org");
    assert_eq!(ssh.repo, "repo");

    assert!(parse_github_remote_url("origin", "https://gitlab.com/org/repo.git").is_none());
    assert!(parse_github_remote_url("origin", "https://github.com/org/repo/extra").is_none());
    assert!(parse_github_remote_url("origin", "/local/path/repo").is_none());
}
