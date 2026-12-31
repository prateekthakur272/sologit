import { Btn } from "@/shared/components/buttons";
import { useGitHubStore } from "@/state/githubStore";
import type { Pref } from "../sections";

/** Search index entries for GitHub accounts (full management lives in `GitHubPanel`). */
export function useGitHubPrefs(onOpenGitHub: () => void): Pref[] {
  const accounts = useGitHubStore((s) => s.accounts);
  return [
    ...accounts.map((acct): Pref => ({
      section: "GitHub",
      title: `@${acct.login}  (${acct.name})`,
      desc: [acct.host, acct.authMethod === "gh-cli" ? "GitHub CLI" : "PAT", acct.isDefault ? "Default" : null]
        .filter(Boolean)
        .join("  ·  "),
      control: <Btn label="Manage" onClick={onOpenGitHub} />,
    })),
    {
      section: "GitHub",
      title: "Connect GitHub account",
      desc: "Personal Access Token or `gh` CLI import for Pull Requests, CI checks, and repository cloning.",
      control: <Btn label="Open GitHub" primary onClick={onOpenGitHub} />,
    },
  ];
}
