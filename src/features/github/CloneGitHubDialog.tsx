import { useCallback, useEffect, useState } from "react";
import { reportError } from "@/features/actions/report";
import * as gh from "@/ipc/github";
import type { GitHubRepoDto } from "@/ipc/github";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { ModalBox } from "@/shared/components/layout";
import { LinearProgress, Skeleton } from "@/shared/components/progress";
import { Segmented } from "@/shared/components/segmented";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppStore } from "@/state/appStore";
import { useGitHubStore } from "@/state/githubStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import styles from "./CloneGitHubDialog.module.css";

interface RepoEntry extends GitHubRepoDto {
  accountLogin: string;
}

type CloneTab = "GitHub" | "URL";

/** Unified Clone Repository dialog: browse all repos across connected GitHub accounts or paste any Git URL. */
export function CloneGitHubDialog() {
  const accounts = useGitHubStore((s) => s.accounts);
  const closeModal = useUiStore((s) => s.closeModal);
  const [tab, setTab] = useState<CloneTab>(accounts.length > 0 ? "GitHub" : "URL");
  const [accountFilter, setAccountFilter] = useState<string>(accounts.length > 1 ? "__all__" : (accounts[0]?.id ?? ""));
  const [query, setQuery] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [repos, setRepos] = useState<RepoEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useSsh, setUseSsh] = useState(false);

  const loadRepos = useCallback(async () => {
    const targets = accountFilter === "__all__" ? accounts : accounts.filter((a) => a.id === accountFilter);
    if (targets.length === 0) {
      setRepos([]);
      return;
    }
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled(
      targets.map(async (acct) => {
        const list = await gh.ghListRepos(acct.id, null, null);
        return list.map((r): RepoEntry => ({ ...r, accountLogin: acct.login }));
      }),
    );
    const seen = new Set<number>();
    const merged: RepoEntry[] = [];
    let firstError: string | null = null;
    for (const res of results) {
      if (res.status === "fulfilled") {
        for (const r of res.value) {
          if (seen.has(r.id)) continue;
          seen.add(r.id);
          merged.push(r);
        }
      } else if (!firstError) {
        const e = res.reason;
        firstError = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);
      }
    }
    merged.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
    setRepos(merged);
    if (merged.length === 0 && firstError) setError(firstError);
    else if (firstError) useUiStore.getState().showToast(firstError, { tone: "warning" });
    setLoading(false);
  }, [accountFilter, accounts]);

  useEffect(() => {
    if (tab !== "GitHub") return;
    let active = true;
    void (async () => {
      if (active) await loadRepos();
    })();
    return () => {
      active = false;
    };
  }, [loadRepos, tab]);

  const q = query.trim().toLowerCase();
  const filtered = q ? repos.filter((r) => r.fullName.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)) : repos;

  const cloneIntoFolder = async (url: string, label: string, folderName?: string) => {
    const dest = await Platform.pickDirectory(`Choose folder to clone ${label}`);
    if (!dest) return;
    const target = folderName ? `${dest.replace(/[\\/]+$/, "")}/${folderName}` : dest;
    closeModal();
    if (await useRepoStore.getState().cloneRepository(url, target)) {
      useAppStore.getState().addRepository(target);
      useUiStore.getState().showToast(`Cloned ${label}`, { tone: "success" });
    } else {
      reportError();
    }
  };

  const handleCloneRepo = (repo: RepoEntry) => cloneIntoFolder(useSsh ? repo.sshUrl : repo.cloneUrl, repo.fullName, repo.name);

  const handleCloneUrl = () => {
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    void cloneIntoFolder(trimmed, trimmed);
  };

  return (
    <ModalBox
      title="Clone Repository"
      onClose={closeModal}
      width={620}
      height={520}
      actions={
        tab === "GitHub" ? (
          <>
            {accounts.length > 0 && <Btn label={useSsh ? "Protocol: SSH" : "Protocol: HTTPS"} onClick={() => setUseSsh((v) => !v)} />}
            {!loading && repos.length > 0 && (
              <span className={styles.count}>
                {filtered.length === repos.length ? `${repos.length} repositories` : `${filtered.length} of ${repos.length}`}
              </span>
            )}
            <div className="grow" />
            <Btn label="Close" onClick={closeModal} />
          </>
        ) : (
          <>
            <div className="grow" />
            <Btn label="Cancel" onClick={closeModal} />
            <Btn label="Choose Folder…" primary enabled={Boolean(manualUrl.trim())} onClick={handleCloneUrl} />
          </>
        )
      }
    >
      <div className={cx("col fill", styles.root)}>
        <div className={cx("row shrink0", styles.tabRow)}>
          <Segmented options={["GitHub", "URL"]} selected={tab} onSelect={(v) => setTab(v as CloneTab)} />
          <div className="grow" />
          {tab === "GitHub" && accounts.length > 1 && (
            <select
              className={styles.select}
              aria-label="Filter by GitHub account"
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
            >
              <option value="__all__">All accounts ({accounts.length})</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  @{a.login}
                </option>
              ))}
            </select>
          )}
          {tab === "GitHub" && accounts.length > 0 && (
            <IconBtn icon={Ic.refresh} size={14} title="Refresh repositories" onClick={() => void loadRepos()} />
          )}
        </div>

        {tab === "GitHub" ? (
          accounts.length === 0 ? (
            <div className={cx("col grow", styles.connectState)}>
              <Ico icon={Ic.gitHub} size={26} tint="var(--outline)" />
              <T text="No GitHub account connected." size={13} weight={600} />
              <T
                text="Connect a GitHub account in Preferences to browse and clone all repositories you have access to."
                size={12}
                color="var(--muted)"
                align="center"
              />
              <Btn label="Connect GitHub…" primary icon={Ic.gitHub} onClick={() => useUiStore.getState().openPreferences("GitHub")} />
            </div>
          ) : (
            <>
              <div className={cx("shrink0", styles.searchRow)}>
                <Field value={query} onChange={setQuery} placeholder="Filter repositories by name or description…" autoFocus />
              </div>

              <div className={cx("col grow overlay-scroll", styles.list)}>
                {loading && <LinearProgress className={styles.progressBar} />}
                {loading ? (
                  <div className={cx("col", styles.skeletonList)}>
                    {["55%", "72%", "48%", "64%", "58%", "44%"].map((w, i) => (
                      <div key={i} className={cx("col", styles.skeletonRow)}>
                        <Skeleton width={w} height={13} />
                        <Skeleton width="35%" height={10} />
                      </div>
                    ))}
                  </div>
                ) : error ? (
                  <div className={styles.empty}>
                    <T text={error} color="var(--err)" size={12} align="center" />
                  </div>
                ) : filtered.length === 0 ? (
                  <div className={styles.empty}>
                    <T
                      text={repos.length === 0 ? "No repositories found for this account." : "No matching repositories."}
                      color="var(--muted)"
                      size={12}
                    />
                  </div>
                ) : (
                  filtered.map((r) => (
                    <button key={r.id} type="button" className={cx("row", styles.item)} onClick={() => void handleCloneRepo(r)}>
                      <Ico icon={Ic.gitHub} size={15} tint="var(--on-surface-variant)" />
                      <div className={cx("col grow", styles.info)}>
                        <div className={cx("row", styles.nameRow)}>
                          <span className={styles.name}>{r.fullName}</span>
                          {r.isPrivate && <span className={styles.pill}>Private</span>}
                          {accountFilter === "__all__" && accounts.length > 1 && <span className={styles.acctTag}>@{r.accountLogin}</span>}
                        </div>
                        {r.description && <span className={styles.desc}>{r.description}</span>}
                      </div>
                      <span className={styles.cloneHint}>Clone</span>
                    </button>
                  ))
                )}
              </div>
            </>
          )
        ) : (
          <div className={cx("col", styles.urlPane)}>
            <span className={styles.urlLabel}>Repository URL (HTTPS or SSH)</span>
            <Field
              value={manualUrl}
              onChange={setManualUrl}
              placeholder="https://github.com/owner/repo.git or git@github.com:owner/repo.git"
              mono
              autoFocus
              onEnter={handleCloneUrl}
            />
          </div>
        )}
      </div>
    </ModalBox>
  );
}
