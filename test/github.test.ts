// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GitHubAccountDto, GitRemoteInfoDto, PullRequestDto } from "@/ipc/github";
import { AppStore } from "@/shared/lib/storage";
import { resolveGitHubAccount, useGitHubStore } from "@/state/githubStore";

const mock = vi.hoisted(() => ({
  files: {} as Record<string, string>,
  onDetect: null as null | ((repoPath: string) => Promise<GitRemoteInfoDto | null>),
  onListPrs: null as null | ((owner: string, repo: string) => Promise<PullRequestDto[]>),
}));

vi.mock("@tauri-apps/api/core", () => ({
  Channel: class {},
  invoke: async (cmd: string, args?: Record<string, unknown>) => {
    if (cmd === "load_data") return { ...mock.files };
    if (cmd === "save_data") mock.files[String(args?.name)] = String(args?.text);
    if (cmd === "detect_github_remote" && mock.onDetect) return mock.onDetect(String(args?.repoPath));
    if (cmd === "gh_list_prs" && mock.onListPrs) return mock.onListPrs(String(args?.owner), String(args?.repo));
    if (cmd === "gh_disconnect_account") return null;
    return null;
  },
}));

const personalAcct: GitHubAccountDto = {
  id: "gh_1",
  login: "personal-dev",
  name: "Personal",
  avatarUrl: "",
  host: "github.com",
  authMethod: "pat",
  scopes: ["repo"],
  profileId: "prof-personal",
  isDefault: true,
};

const workAcct: GitHubAccountDto = {
  id: "gh_2",
  login: "work-dev",
  name: "Work",
  avatarUrl: "",
  host: "github.com",
  authMethod: "gh-cli",
  scopes: ["repo", "read:org"],
  profileId: "prof-work",
  isDefault: false,
};

beforeEach(async () => {
  mock.files = {};
  mock.onDetect = null;
  mock.onListPrs = null;
  await AppStore.load();
  useGitHubStore.setState({
    accounts: [],
    activeRemote: null,
    activeAccountId: null,
    prs: [],
    prsError: null,
    selectedPr: null,
    selectedPrNumber: null,
    checks: null,
  });
});

describe("GitHub integration store & storage", () => {
  it("strips unexpected token fields and enforces a single default account", async () => {
    mock.files["github.json"] = JSON.stringify([
      { ...personalAcct, token: "SECRET_SHOULD_BE_DROPPED", isDefault: true },
      { ...workAcct, isDefault: true },
    ]);
    await AppStore.load();
    const loaded = AppStore.loadGitHubAccounts();
    expect(loaded).toHaveLength(2);
    expect("token" in loaded[0]).toBe(false);
    expect(loaded.filter((a) => a.isDefault)).toHaveLength(1);
    expect(loaded[0].id).toBe("gh_1");
  });

  it("resolves linked profile account, falling back to default then first", () => {
    expect(resolveGitHubAccount([], "prof-work")).toBeNull();
    expect(resolveGitHubAccount([personalAcct, workAcct], "prof-work")?.id).toBe("gh_2");
    expect(resolveGitHubAccount([personalAcct, workAcct], "unknown")?.id).toBe("gh_1");
    expect(resolveGitHubAccount([{ ...personalAcct, isDefault: false }, workAcct], null)?.id).toBe("gh_1");
  });

  it("guards against stale async remote detection responses", async () => {
    useGitHubStore.setState({ accounts: [personalAcct, workAcct] });
    const resolvers: Record<string, (v: GitRemoteInfoDto | null) => void> = {};
    mock.onDetect = (repoPath) => new Promise((resolve) => (resolvers[repoPath] = resolve));
    mock.onListPrs = async () => [];

    const first = useGitHubStore.getState().refreshRemote("/repo/slow", "prof-personal");
    const second = useGitHubStore.getState().refreshRemote("/repo/fast", "prof-work");

    resolvers["/repo/fast"]({
      name: "origin",
      rawUrl: "git@github.com:acme/fast.git",
      host: "github.com",
      owner: "acme",
      repo: "fast",
      webUrl: "https://github.com/acme/fast",
    });
    await second;
    expect(useGitHubStore.getState().activeRemote?.repo).toBe("fast");
    expect(useGitHubStore.getState().activeAccountId).toBe("gh_2");

    resolvers["/repo/slow"]({
      name: "origin",
      rawUrl: "https://github.com/me/slow.git",
      host: "github.com",
      owner: "me",
      repo: "slow",
      webUrl: "https://github.com/me/slow",
    });
    await first;
    expect(useGitHubStore.getState().activeRemote?.repo).toBe("fast");
  });

  it("promotes the next account to default on disconnect", async () => {
    useGitHubStore.setState({ accounts: [personalAcct, workAcct] });
    await useGitHubStore.getState().disconnectAccount("gh_1");
    const remaining = useGitHubStore.getState().accounts;
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe("gh_2");
    expect(remaining[0].isDefault).toBe(true);
  });
});
