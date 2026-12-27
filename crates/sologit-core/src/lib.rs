pub mod cli;
pub mod error;
pub mod model;
pub mod read;
pub mod vcs;
pub mod watch;
pub mod write;

pub use error::{AppError, Result};
pub use model::*;
