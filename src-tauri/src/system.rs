//! Desktop integration that isn't Git: the `~/.sologit` data folder, the log,
//! the file manager, the update check and facts about the host.

use std::fs;
use std::io::Write;
use std::path::PathBuf;
use std::process::Command;
use std::time::Duration;

use serde::Serialize;

const DATA_FILES: [&str; 6] = [
    "settings.json",
    "state.json",
    "prefs.json",
    "window.json",
    "profiles.json",
    "github.json",
];
const MAX_LOG_BYTES: u64 = 1_000_000;

pub fn data_dir() -> PathBuf {
    if let Some(dir) = std::env::var_os("SOLOGIT_HOME") {
        return PathBuf::from(dir);
    }
    let (first, second) = if cfg!(windows) {
        ("USERPROFILE", "HOME")
    } else {
        ("HOME", "USERPROFILE")
    };
    let home = std::env::var_os(first)
        .or_else(|| std::env::var_os(second))
        .unwrap_or_default();
    PathBuf::from(home).join(".sologit")
}

/// Contents of every saved data file that exists, keyed by file name.
#[tauri::command]
pub fn load_data() -> std::collections::HashMap<String, String> {
    let dir = data_dir();
    DATA_FILES
        .iter()
        .filter_map(|name| {
            fs::read_to_string(dir.join(name))
                .ok()
                .map(|text| (name.to_string(), text))
        })
        .collect()
}

#[tauri::command]
pub fn save_data(name: String, text: String) -> Result<(), String> {
    if !DATA_FILES.contains(&name.as_str()) {
        return Err(format!("Unknown data file: {name}"));
    }
    let dir = data_dir();
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    fs::write(dir.join(name), text).map_err(|e| e.to_string())
}

/// Appends a line to `sologit.log`, moving it to `.old` once it passes 1 MB.
#[tauri::command]
pub fn append_log(line: String) {
    eprintln!("{line}");
    let dir = data_dir();
    let _ = fs::create_dir_all(&dir);
    let file = dir.join("sologit.log");
    if fs::metadata(&file).is_ok_and(|m| m.len() > MAX_LOG_BYTES) {
        let _ = fs::rename(&file, dir.join("sologit.log.old"));
    }
    if let Ok(mut f) = fs::OpenOptions::new().create(true).append(true).open(file) {
        let _ = writeln!(f, "{line}");
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HostInfo {
    os: &'static str,
    os_version: String,
    data_dir: String,
}

#[tauri::command]
pub fn host_info() -> HostInfo {
    let probe = if cfg!(windows) {
        Command::new("cmd").args(["/C", "ver"]).output()
    } else if cfg!(target_os = "macos") {
        Command::new("sw_vers").arg("-productVersion").output()
    } else {
        Command::new("uname").arg("-r").output()
    };
    HostInfo {
        os: std::env::consts::OS,
        os_version: probe
            .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
            .unwrap_or_default(),
        data_dir: data_dir().to_string_lossy().into_owned(),
    }
}

/// Shows `path` in the file manager: its parent folder opens with the item selected.
#[tauri::command]
pub fn reveal_path(path: String) {
    let res = if cfg!(target_os = "macos") {
        Command::new("open").args(["-R", &path]).spawn()
    } else if cfg!(windows) {
        Command::new("explorer").args(["/select,", &path]).spawn()
    } else {
        let parent = PathBuf::from(&path)
            .parent()
            .map(|p| p.to_path_buf())
            .unwrap_or_else(|| PathBuf::from(&path));
        Command::new("xdg-open").arg(parent).spawn()
    };
    let _ = res;
}

#[derive(Serialize)]
pub struct HttpReply {
    status: u16,
    location: Option<String>,
    body: String,
}

/// A GET for the update check, limited to GitHub. The webview can't do this itself:
/// CORS hides the redirect the check reads.
#[tauri::command]
pub async fn update_get(
    url: String,
    user_agent: String,
    accept: Option<String>,
) -> Result<HttpReply, String> {
    let parsed = reqwest::Url::parse(&url).map_err(|_| "unexpected answer from GitHub")?;
    let host = parsed.host_str().unwrap_or_default();
    if parsed.scheme() != "https" || !(host == "github.com" || host == "api.github.com") {
        return Err("unexpected answer from GitHub".into());
    }
    let describe = |e: reqwest::Error| {
        if e.is_timeout() {
            "GitHub did not answer in time".to_string()
        } else {
            "no connection to GitHub".to_string()
        }
    };
    let client = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(10))
        .build()
        .map_err(describe)?;
    let mut req = client.get(parsed).header("User-Agent", user_agent);
    if let Some(accept) = accept {
        req = req.header("Accept", accept);
    }
    let res = req.send().await.map_err(describe)?;
    let status = res.status().as_u16();
    let location = res
        .headers()
        .get("location")
        .and_then(|v| v.to_str().ok())
        .map(String::from);
    let body = res.text().await.map_err(describe)?;
    Ok(HttpReply {
        status,
        location,
        body,
    })
}
