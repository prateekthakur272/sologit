use std::time::Duration;

use tokio::process::Command;

const KEYRING_SERVICE: &str = "app.sologit.github";

fn entry(account_id: &str) -> Result<keyring::Entry, String> {
    keyring::Entry::new(KEYRING_SERVICE, account_id)
        .map_err(|e| format!("OS keychain unavailable: {e}"))
}

/// Stores a GitHub access token exclusively in the OS keychain.
pub fn store_token(account_id: &str, token: &str) -> Result<(), String> {
    let trimmed = token.trim();
    if trimmed.is_empty() {
        return Err("Token cannot be empty".into());
    }
    entry(account_id)?
        .set_password(trimmed)
        .map_err(|e| format!("Could not save token to keychain: {e}"))
}

/// Loads a GitHub access token from the OS keychain.
pub fn load_token(account_id: &str) -> Result<String, String> {
    entry(account_id)?
        .get_password()
        .map_err(|_| "GitHub token not found in keychain. Reconnect your account.".to_string())
}

/// Deletes a GitHub access token from the OS keychain (ignores missing entries).
pub fn delete_token(account_id: &str) {
    if let Ok(ent) = entry(account_id) {
        let _ = ent.delete_credential();
    }
}

/// Attempts to read an existing token from the GitHub CLI (`gh auth token`).
pub async fn import_gh_cli_token() -> Result<String, String> {
    let fut = Command::new("gh").args(["auth", "token"]).output();
    let out = tokio::time::timeout(Duration::from_secs(5), fut)
        .await
        .map_err(|_| "Timed out running `gh auth token`".to_string())?
        .map_err(|_| "GitHub CLI (`gh`) is not installed or not on PATH".to_string())?;
    if !out.status.success() {
        return Err("Not signed in to GitHub CLI. Run `gh auth login` first.".into());
    }
    let token = String::from_utf8_lossy(&out.stdout).trim().to_string();
    if token.is_empty() {
        return Err("`gh auth token` returned an empty token".into());
    }
    Ok(token)
}
