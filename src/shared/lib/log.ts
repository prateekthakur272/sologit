import { invoke } from "@tauri-apps/api/core";

/** The one place the app records what happened. Never pass passwords, tokens, or secrets. */
function log(level: "INFO" | "WARNING" | "ERROR", tag: string, message: string, cause?: unknown) {
  const t = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  const stamp = `${t.getFullYear()}-${two(t.getMonth() + 1)}-${two(t.getDate())} ${two(t.getHours())}:${two(t.getMinutes())}:${two(t.getSeconds())}.${String(t.getMilliseconds()).padStart(3, "0")}`;
  let line = `${stamp} ${level} [${tag}] ${message}`;
  if (cause !== undefined) {
    line += `\n${cause instanceof Error ? `${cause.name}: ${cause.message}\n${cause.stack ?? ""}`.trimEnd() : String(cause)}`;
  }
  invoke("append_log", { line }).catch(() => console.log(line));
}

export const Log = {
  info: (tag: string, message: string) => log("INFO", tag, message),
  warning: (tag: string, message: string, cause?: unknown) => log("WARNING", tag, message, cause),
  error: (tag: string, message: string, cause?: unknown) => log("ERROR", tag, message, cause),
};
