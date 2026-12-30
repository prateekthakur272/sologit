//! Filesystem watching.

use super::error::BridgeError;
use serde::Serialize;
use sologit_core::read::repo::open_gix_repo;
use sologit_core::watch::watch_repository;
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use tauri::ipc::Channel;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WatchEventDto {
    pub repo_path: String,
    pub reason: String,
    pub timestamp_ms: i64,
}

fn watchers() -> &'static Mutex<HashMap<u64, Arc<AtomicBool>>> {
    static MAP: OnceLock<Mutex<HashMap<u64, Arc<AtomicBool>>>> = OnceLock::new();
    MAP.get_or_init(|| Mutex::new(HashMap::new()))
}

#[tauri::command]
pub async fn watch_repo(
    repo_path: String,
    watch_id: u64,
    on_event: Channel<WatchEventDto>,
) -> Result<(), BridgeError> {
    let repo = open_gix_repo(&PathBuf::from(&repo_path))?;
    let git_dir = repo.path().to_path_buf();
    let workdir = repo
        .workdir()
        .map(|w| w.to_path_buf())
        .unwrap_or_else(|| git_dir.clone());

    let cancel = Arc::new(AtomicBool::new(false));
    if let Ok(mut map) = watchers().lock()
        && let Some(prev) = map.insert(watch_id, Arc::clone(&cancel))
    {
        prev.store(true, Ordering::Relaxed);
    }

    let res = tauri::async_runtime::spawn_blocking({
        let cancel = Arc::clone(&cancel);
        move || {
            watch_repository(workdir, git_dir, cancel, move |ev| {
                let _ = on_event.send(WatchEventDto {
                    repo_path: ev.repo_path,
                    reason: ev.reason,
                    timestamp_ms: ev.timestamp_ms,
                });
            })
        }
    })
    .await;

    if let Ok(mut map) = watchers().lock()
        && map.get(&watch_id).is_some_and(|f| Arc::ptr_eq(f, &cancel))
    {
        map.remove(&watch_id);
    }

    match res {
        Ok(r) => r.map_err(Into::into),
        Err(_) => Ok(()),
    }
}

#[tauri::command]
pub fn stop_watch(watch_id: u64) {
    if let Ok(mut map) = watchers().lock()
        && let Some(flag) = map.remove(&watch_id)
    {
        flag.store(true, Ordering::Relaxed);
    }
}
