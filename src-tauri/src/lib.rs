mod commands;
mod github;
mod system;
mod window;

use tauri::{Manager, WindowEvent};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .manage(window::Floating::default())
        .setup(|app| {
            if let Some(win) = app.get_webview_window("main") {
                // Windows / Linux draw their own title bar and caption buttons.
                #[cfg(not(target_os = "macos"))]
                let _ = win.set_decorations(false);
                window::restore(&win);
                // The frontend shows the window after its first paint; this is the
                // safety net should it fail to load.
                let fallback = win.clone();
                tauri::async_runtime::spawn(async move {
                    tokio::time::sleep(std::time::Duration::from_secs(3)).await;
                    let _ = fallback.show();
                });
            }
            Ok(())
        })
        .on_window_event(|win, event| {
            if matches!(
                event,
                WindowEvent::Resized(_)
                    | WindowEvent::Moved(_)
                    | WindowEvent::CloseRequested { .. }
            ) {
                window::save(win);
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::repository::check_git_available,
            commands::repository::open_repo,
            commands::history::load_commit_graph,
            commands::changes::load_status,
            commands::changes::load_diff,
            commands::history::load_commit_diff,
            commands::changes::stage_file,
            commands::changes::unstage_file,
            commands::changes::stage_all,
            commands::changes::unstage_all,
            commands::changes::commit_changes,
            commands::watch::watch_repo,
            commands::watch::stop_watch,
            commands::changes::discard_file,
            commands::branches::create_branch,
            commands::branches::switch_branch,
            commands::branches::delete_branch,
            commands::stash::list_stashes,
            commands::stash::push_stash,
            commands::stash::apply_stash,
            commands::stash::pop_stash,
            commands::stash::drop_stash,
            commands::remote::fetch_remote,
            commands::remote::pull_remote,
            commands::remote::push_remote,
            commands::changes::stage_files,
            commands::changes::unstage_files,
            commands::changes::undo_last_commit,
            commands::stash::load_stash_diff,
            commands::history::load_commit_files,
            commands::history::load_commit_file_diff,
            commands::changes::discard_all,
            commands::repository::init_repo,
            commands::repository::clone_repo,
            commands::branches::merge_branch,
            commands::history::cherry_pick_commit,
            commands::history::revert_commit,
            commands::branches::create_worktree,
            commands::branches::remove_worktree,
            commands::conflicts::load_conflicted_files,
            commands::conflicts::load_conflict_file,
            commands::conflicts::resolve_conflict_file,
            commands::conflicts::resolve_conflict_block,
            commands::conflicts::auto_resolve_conflicts,
            commands::history::load_file_blame,
            commands::history::load_commit_signature,
            commands::conflicts::start_rebase,
            commands::conflicts::continue_rebase,
            commands::conflicts::abort_rebase,
            commands::conflicts::skip_rebase,
            commands::conflicts::abort_merge,
            commands::changes::apply_hunk_patch,
            commands::history::load_reflog,
            commands::history::time_travel_to,
            commands::repository::read_repo_identity,
            commands::repository::apply_repo_identity,
            commands::repository::clear_repo_identity,
            commands::repository::check_key_file,
            commands::repository::read_repos_summary,
            commands::branches::rename_branch,
            commands::branches::merge_squash,
            commands::branches::create_tag,
            commands::branches::delete_tag,
            commands::branches::push_tag,
            commands::history::reset_to_commit,
            commands::conflicts::abort_cherry_pick,
            commands::conflicts::abort_revert,
            commands::remote::push_force_with_lease,
            commands::stash::stash_to_branch,
            commands::maintenance::untrack_and_ignore,
            commands::maintenance::purge_path_from_history,
            commands::maintenance::optimize_repo,
            commands::maintenance::find_large_files,
            commands::maintenance::clean_untracked_dry_run,
            commands::maintenance::clean_untracked,
            commands::remote::prune_remote_branches,
            commands::github::detect_github_remote,
            commands::github::gh_connect_pat,
            commands::github::gh_import_cli_token,
            commands::github::gh_disconnect_account,
            commands::github::gh_list_repos,
            commands::github::gh_list_prs,
            commands::github::gh_get_pr,
            commands::github::gh_create_pr,
            commands::github::gh_checkout_pr,
            commands::github::gh_commit_checks,
            commands::github::gh_list_workflow_runs,
            commands::github::gh_list_workflow_jobs,
            system::load_data,
            system::save_data,
            system::append_log,
            system::host_info,
            system::reveal_path,
            system::update_get,
        ])
        .run(tauri::generate_context!())
        .expect("error while running SoloGit");
}
