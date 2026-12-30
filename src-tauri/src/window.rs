//! Restores the saved window geometry and keeps `window.json` up to date.
//! Sizes and positions are logical pixels, the same as earlier releases wrote.

use serde::{Deserialize, Serialize};
use tauri::{LogicalPosition, LogicalSize, Manager, WebviewWindow};

use crate::system::{data_dir, save_data};

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct Geometry {
    width: f64,
    height: f64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    x: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    y: Option<f64>,
    #[serde(default)]
    maximized: bool,
}

/// The last un-maximized geometry, so maximizing doesn't overwrite it.
#[derive(Default)]
pub struct Floating(std::sync::Mutex<Option<Geometry>>);

fn load() -> Option<Geometry> {
    let text = std::fs::read_to_string(data_dir().join("window.json")).ok()?;
    let g: Geometry = serde_json::from_str(&text).ok()?;
    (g.width >= 200.0 && g.height >= 150.0).then_some(g)
}

fn on_screen(win: &WebviewWindow, x: f64, y: f64) -> bool {
    let (px, py) = (x + 40.0, y + 20.0);
    win.available_monitors().is_ok_and(|monitors| {
        monitors.iter().any(|m| {
            let s = m.scale_factor();
            let left = m.position().x as f64 / s;
            let top = m.position().y as f64 / s;
            let w = m.size().width as f64 / s;
            let h = m.size().height as f64 / s;
            px > left && px < left + w && py >= top && py < top + h
        })
    })
}

pub fn restore(win: &WebviewWindow) {
    let saved = load();
    if let Some(g) = saved {
        let _ = win.set_size(LogicalSize::new(g.width, g.height));
        match (g.x, g.y) {
            (Some(x), Some(y)) if on_screen(win, x, y) => {
                let _ = win.set_position(LogicalPosition::new(x, y));
            }
            _ => {
                let _ = win.center();
            }
        }
        if g.maximized {
            let _ = win.maximize();
        }
    }
    if let Ok(mut f) = win.state::<Floating>().0.lock() {
        *f = saved;
    }
}

pub fn save(win: &tauri::Window) {
    let maximized = win.is_maximized().unwrap_or(false);
    let state = win.state::<Floating>();
    let Ok(mut floating) = state.0.lock() else {
        return;
    };
    if !maximized
        && !win.is_fullscreen().unwrap_or(false)
        && !win.is_minimized().unwrap_or(false)
        && let (Ok(scale), Ok(size), Ok(pos)) =
            (win.scale_factor(), win.inner_size(), win.outer_position())
    {
        let size = size.to_logical::<f64>(scale);
        let pos = pos.to_logical::<f64>(scale);
        *floating = Some(Geometry {
            width: size.width,
            height: size.height,
            x: Some(pos.x),
            y: Some(pos.y),
            maximized: false,
        });
    }
    if let Some(mut g) = *floating {
        g.maximized = maximized;
        if let Ok(text) = serde_json::to_string_pretty(&g) {
            let _ = save_data("window.json".into(), text);
        }
    }
}
