import { Platform } from "@/shared/lib/platform";

/** How to install Git on the platform we are running on. */
export function gitInstallGuide() {
  const [command, url, osName] = Platform.isMac
    ? ["xcode-select --install", "https://git-scm.com/download/mac", "macOS"]
    : Platform.isWindows
      ? ["winget install --id Git.Git -e --source winget", "https://git-scm.com/download/win", "Windows"]
      : ["sudo apt install git", "https://git-scm.com/download/linux", "Linux"];
  return { command, url, osName };
}
