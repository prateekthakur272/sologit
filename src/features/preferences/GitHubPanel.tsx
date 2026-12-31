import { useState } from "react";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { SectionLabel, T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppStore } from "@/state/appStore";
import { useGitHubStore } from "@/state/githubStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import styles from "./GitHubPanel.module.css";

const CREATE_TOKEN_URL = "https://github.com/settings/tokens/new?description=SoloGit&scopes=repo,read:org";

/** Preferences panel for connecting GitHub accounts and linking them to Git profiles. */
export function GitHubPanel() {
  const accounts = useGitHubStore((s) => s.accounts);
  const authBusy = useGitHubStore((s) => s.authBusy);
  const authError = useGitHubStore((s) => s.authError);
  const connectPat = useGitHubStore((s) => s.connectPat);
  const importCliToken = useGitHubStore((s) => s.importCliToken);
  const disconnectAccount = useGitHubStore((s) => s.disconnectAccount);
  const linkAccountToProfile = useGitHubStore((s) => s.linkAccountToProfile);
  const setDefaultAccount = useGitHubStore((s) => s.setDefaultAccount);
  const clearAuthError = useGitHubStore((s) => s.clearAuthError);
  const refreshRemote = useGitHubStore((s) => s.refreshRemote);

  const profiles = useAppStore((s) => s.profiles);
  const repoProfiles = useAppStore((s) => s.repoProfiles);
  const activePath = useRepoStore((s) => s.activePath);
  const headCommit = useRepoStore((s) => s.snapshot?.info.headCommit ?? null);
  const showToast = useUiStore((s) => s.showToast);

  const [token, setToken] = useState("");
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const syncActiveRepo = () => {
    const pid = activePath ? (repoProfiles[activePath] ?? null) : null;
    void refreshRemote(activePath, pid, headCommit);
  };

  const handleConnectPat = async () => {
    const trimmed = token.trim();
    if (!trimmed) return;
    const acct = await connectPat(trimmed, selectedProfileId || null);
    if (acct) {
      setToken("");
      showToast(`Connected GitHub account @${acct.login}`, { tone: "success" });
      syncActiveRepo();
    }
  };

  const handleImportCli = async () => {
    const acct = await importCliToken(selectedProfileId || null);
    if (acct) {
      showToast(`Imported @${acct.login} from GitHub CLI`, { tone: "success" });
      syncActiveRepo();
    }
  };

  return (
    <div className={cx("col", styles.panel)}>
      <section className={cx("col", styles.section)}>
        <div className={cx("row", styles.sectionHead)}>
          <SectionLabel text={`CONNECTED ACCOUNTS (${accounts.length})`} />
          <span className={styles.hint}>Tokens stored in OS keychain</span>
        </div>

        {accounts.length === 0 ? (
          <div className={cx("col", styles.empty)}>
            <Ico icon={Ic.gitHub} size={22} tint="var(--outline)" />
            <T text="No GitHub accounts connected." size={12.5} weight={600} />
            <T
              text="Connect a token or import from `gh` CLI to browse Pull Requests, CI checks, and clone repos."
              size={12}
              color="var(--on-surface-variant)"
            />
          </div>
        ) : (
          <div className={styles.list}>
            {accounts.map((acct) => {
              const confirming = confirmRemoveId === acct.id;
              return (
                <div key={acct.id} className={cx("row", styles.row)}>
                  <div className={styles.avatar}>
                    {acct.avatarUrl ? (
                      <img src={acct.avatarUrl} alt={acct.login} className={styles.avatarImg} />
                    ) : (
                      (acct.login[0] ?? "?").toUpperCase()
                    )}
                  </div>
                  <div className={cx("col grow", styles.body)}>
                    <div className={cx("row", styles.titleRow)}>
                      <span className={styles.login}>@{acct.login}</span>
                      {acct.isDefault && <span className={cx(styles.badge, styles.badgePrimary)}>Default</span>}
                      <span className={styles.badge}>{acct.authMethod === "gh-cli" ? "gh CLI" : "PAT"}</span>
                    </div>
                    <span className={styles.sub}>{acct.name}</span>
                    <div className={cx("row", styles.linkRow)}>
                      <span className={styles.linkLabel}>Profile:</span>
                      <select
                        className={styles.select}
                        aria-label={`Link Git profile for @${acct.login}`}
                        value={acct.profileId ?? ""}
                        onChange={(e) => {
                          linkAccountToProfile(acct.id, e.target.value || null);
                          syncActiveRepo();
                        }}
                      >
                        <option value="">Any profile</option>
                        {profiles.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label} ({p.email})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className={cx("row shrink0", styles.actions)}>
                    {confirming ? (
                      <>
                        <Btn label="Cancel" onClick={() => setConfirmRemoveId(null)} />
                        <Btn
                          label="Disconnect"
                          danger
                          onClick={() => {
                            void disconnectAccount(acct.id).then(() => {
                              setConfirmRemoveId(null);
                              showToast(`Disconnected @${acct.login}`, { tone: "success" });
                            });
                          }}
                        />
                      </>
                    ) : (
                      <>
                        <IconBtn
                          icon={Ic.star}
                          size={15}
                          title={acct.isDefault ? "Default GitHub account" : "Set as default GitHub account"}
                          color={acct.isDefault ? "var(--primary)" : "var(--on-surface-variant)"}
                          onClick={() => setDefaultAccount(acct.id)}
                        />
                        <IconBtn
                          icon={Ic.delete}
                          size={15}
                          title="Disconnect account"
                          color="var(--err)"
                          onClick={() => setConfirmRemoveId(acct.id)}
                        />
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className={cx("col", styles.card)}>
        <div className={cx("row", styles.cardHead)}>
          <span className={styles.cardTitle}>Connect account</span>
          <Btn label="Create Token…" icon={Ic.open} onClick={() => void Platform.openUrl(CREATE_TOKEN_URL)} />
        </div>

        <div className={cx("col", styles.field)}>
          <span className={styles.label}>Personal Access Token (classic or fine-grained)</span>
          <div className={cx("row", styles.tokenRow)}>
            <div className="grow">
              <Field
                value={token}
                onChange={(v) => {
                  setToken(v);
                  if (authError) clearAuthError();
                }}
                placeholder="ghp_… or github_pat_…"
                mono
                password
              />
            </div>
            <Btn
              label={authBusy ? "Connecting…" : "Connect"}
              primary
              enabled={!authBusy && Boolean(token.trim())}
              onClick={() => void handleConnectPat()}
            />
          </div>
        </div>

        {profiles.length > 0 && (
          <div className={cx("row", styles.linkRow)}>
            <span className={styles.linkLabel}>Link to profile (optional):</span>
            <select className={styles.select} value={selectedProfileId} onChange={(e) => setSelectedProfileId(e.target.value)}>
              <option value="">None</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.email})
                </option>
              ))}
            </select>
          </div>
        )}

        {authError && <span className={styles.error}>{authError}</span>}

        <div className={cx("row", styles.cliFooter)}>
          <span className={styles.cliHint}>Already authenticated with GitHub CLI?</span>
          <Btn label="Import from `gh` CLI" icon={Ic.terminal} enabled={!authBusy} onClick={() => void handleImportCli()} />
        </div>
      </section>
    </div>
  );
}
