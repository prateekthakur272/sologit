import { useState } from "react";
import { applyProfile, clearRepoProfile } from "@/features/actions/profiles";
import { reportError } from "@/features/actions/report";
import {
  countReposByProfile,
  createProfileId,
  draftFromIdentity,
  draftFromProfile,
  extractSshKeyPath,
  getRepoProfileStatus,
} from "@/features/profiles/profileUtils";
import { useProfileDraft } from "@/features/profiles/useProfileDraft";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { SectionLabel, T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { basename, type GitProfile } from "@/shared/lib/model";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import { ProfileForm } from "./ProfileForm";
import styles from "./ProfilesPanel.module.css";

/** Rich management view for Git identity profiles in Preferences. */
export function ProfilesPanel() {
  const profiles = useAppStore((s) => s.profiles);
  const repoProfiles = useAppStore((s) => s.repoProfiles);
  const addProfile = useAppStore((s) => s.addProfile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const setDefaultProfile = useAppStore((s) => s.setDefaultProfile);
  const removeProfile = useAppStore((s) => s.removeProfile);

  const activePath = useRepoStore((s) => s.activePath);
  const identity = useRepoStore((s) => s.identity);
  const showToast = useUiStore((s) => s.showToast);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  const form = useProfileDraft({}, { existing: profiles, editingId });
  const repoCounts = countReposByProfile(repoProfiles);
  const assignedId = activePath ? (repoProfiles[activePath] ?? null) : null;
  const assignedProfile = assignedId ? (profiles.find((p) => p.id === assignedId) ?? null) : null;
  const status = getRepoProfileStatus(identity, assignedProfile);
  const activeSsh = identity ? extractSshKeyPath(identity.sshCommand) : "";

  const startEdit = (profile: GitProfile) => {
    setEditingId(profile.id);
    setConfirmRemoveId(null);
    form.load(draftFromProfile(profile));
  };

  const cancelEdit = () => {
    setEditingId(null);
    form.clear();
  };

  const submitForm = () => {
    if (!form.valid) {
      form.touchAll();
      return;
    }
    if (editingId) {
      const updated = form.build(editingId);
      updateProfile(updated);
      showToast(`Updated profile "${updated.label}"`);
      setEditingId(null);
      form.clear();
    } else {
      const created = form.build(createProfileId());
      addProfile(created);
      showToast(`Added profile "${created.label}"`);
      form.clear();
    }
  };

  const handleApply = async (profile: GitProfile) => {
    if (await applyProfile(profile)) showToast(`Applied profile "${profile.label}" to repo`);
    else reportError();
  };

  const handleClearLocal = async () => {
    if (await clearRepoProfile()) showToast("Cleared local identity overrides");
    else reportError();
  };

  const handleImportCurrent = () => {
    if (!identity || !identity.name || !identity.email) return;
    setEditingId(null);
    form.load(draftFromIdentity(identity, activePath ? basename(activePath) : "Imported"));
  };

  const editingProfile = editingId ? profiles.find((p) => p.id === editingId) : undefined;

  return (
    <div className={cx("col", styles.panel)}>
      {activePath && (
        <section className={cx("col", styles.repoCard, status === "drifted" && styles.repoCardWarn)}>
          <div className={cx("row", styles.repoHeader)}>
            <div className={cx("row", styles.repoTitleRow)}>
              <Ico icon={Ic.folder} size={15} tint={status === "drifted" ? "var(--warn)" : "var(--primary)"} />
              <span className={styles.repoName}>{basename(activePath)}</span>
              {identity && (
                <span className={cx(styles.badge, identity.isLocal ? styles.badgeLocal : styles.badgeGlobal)}>
                  {identity.isLocal ? "LOCAL" : "GLOBAL"}
                </span>
              )}
              {status === "matched" && <span className={cx(styles.badge, styles.badgeOk)}>Matched</span>}
              {status === "drifted" && <span className={cx(styles.badge, styles.badgeWarn)}>Drifted</span>}
            </div>
            <div className={cx("row", styles.repoActions)}>
              {status === "drifted" && assignedProfile && (
                <Btn label={`Re-apply ${assignedProfile.label}`} primary onClick={() => void handleApply(assignedProfile)} />
              )}
              {identity?.name && identity.email && status !== "matched" && (
                <Btn label="Import as Profile" icon={Ic.add} onClick={handleImportCurrent} />
              )}
              {identity?.isLocal && <Btn label="Use Global" onClick={() => void handleClearLocal()} />}
            </div>
          </div>

          <div className={cx("row", styles.repoDetails)}>
            <T
              text={identity?.email ? `${identity.name} <${identity.email}>` : "No Git identity configured for this repository."}
              size={12}
              mono={Boolean(identity?.email)}
              color="var(--on-surface-variant)"
            />
            {activeSsh && (
              <span className={cx("row", styles.metaChip)}>
                <Ico icon={Ic.key} size={11} tint="var(--on-surface-variant)" />
                {basename(activeSsh)}
              </span>
            )}
            {identity?.gpgSign && identity.signingKey && (
              <span className={cx("row", styles.metaChip)}>
                <Ico icon={Ic.shield} size={11} tint="var(--on-surface-variant)" />
                Signed ({identity.gpgFormat === "ssh" ? "SSH" : "OpenPGP"})
              </span>
            )}
          </div>

          {status === "drifted" && assignedProfile && (
            <span className={styles.driftNote}>
              Local .git/config no longer matches assigned profile “{assignedProfile.label}”. Re-apply to restore its identity and keys.
            </span>
          )}
        </section>
      )}

      <section className={cx("col", styles.section)}>
        <div className={cx("row", styles.sectionHead)}>
          <SectionLabel text={`SAVED PROFILES (${profiles.length})`} />
          <span className={styles.storageHint}>~/.sologit/profiles.json</span>
        </div>

        {profiles.length === 0 ? (
          <div className={cx("col", styles.empty)}>
            <Ico icon={Ic.person} size={22} tint="var(--outline)" />
            <T text="No saved profiles yet." size={12.5} weight={600} />
            <T
              text="Create profiles for Personal, Work, or OSS to switch repo identities safely."
              size={12}
              color="var(--on-surface-variant)"
            />
          </div>
        ) : (
          <div className={styles.list}>
            {profiles.map((profile) => {
              const count = repoCounts[profile.id] ?? 0;
              const isAssigned = profile.id === assignedId;
              const isEditing = profile.id === editingId;
              const confirming = profile.id === confirmRemoveId;
              const initial = (profile.label.trim()[0] ?? "?").toUpperCase();

              return (
                <div key={profile.id} className={cx("row", styles.profileRow, isEditing && styles.profileRowEditing)}>
                  <div className={styles.avatar}>{initial}</div>
                  <div className={cx("col grow", styles.profileBody)}>
                    <div className={cx("row", styles.profileTitleRow)}>
                      <span className={styles.profileLabel}>{profile.label}</span>
                      {profile.isDefault && <span className={cx(styles.badge, styles.badgeLocal)}>Default</span>}
                      {isAssigned && status === "matched" && <span className={cx(styles.badge, styles.badgeOk)}>Active</span>}
                      {isAssigned && status === "drifted" && <span className={cx(styles.badge, styles.badgeWarn)}>Drifted</span>}
                      {count > 0 && (
                        <span className={styles.usage}>
                          {count} {count === 1 ? "repo" : "repos"}
                        </span>
                      )}
                    </div>
                    <span className={styles.identityLine}>
                      {profile.name} &lt;{profile.email}&gt;
                    </span>
                    {(profile.sshKeyPath || profile.signingKey) && (
                      <div className={cx("row", styles.chips)}>
                        {profile.sshKeyPath && (
                          <span className={cx("row", styles.metaChip)} title={profile.sshKeyPath}>
                            <Ico icon={Ic.key} size={11} tint="var(--on-surface-variant)" />
                            {basename(profile.sshKeyPath)}
                          </span>
                        )}
                        {profile.signingKey && (
                          <span className={cx("row", styles.metaChip)} title={profile.signingKey}>
                            <Ico icon={Ic.shield} size={11} tint="var(--on-surface-variant)" />
                            {profile.signingFormat === "ssh" ? "SSH Sign" : "OpenPGP Sign"}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className={cx("row shrink0", styles.rowActions)}>
                    {confirming ? (
                      <>
                        <Btn label="Cancel" onClick={() => setConfirmRemoveId(null)} />
                        <Btn
                          label="Delete"
                          danger
                          onClick={() => {
                            if (editingId === profile.id) cancelEdit();
                            removeProfile(profile.id);
                            setConfirmRemoveId(null);
                            showToast(`Removed profile "${profile.label}"`);
                          }}
                        />
                      </>
                    ) : (
                      <>
                        {activePath && !(isAssigned && status === "matched") && (
                          <Btn label="Apply" onClick={() => void handleApply(profile)} />
                        )}
                        <IconBtn
                          icon={Ic.star}
                          size={15}
                          title={profile.isDefault ? "Default profile" : "Set as default profile"}
                          color={profile.isDefault ? "var(--primary)" : "var(--on-surface-variant)"}
                          onClick={() => setDefaultProfile(profile.isDefault ? null : profile.id)}
                        />
                        <IconBtn icon={Ic.edit} size={15} title="Edit profile" onClick={() => startEdit(profile)} />
                        <IconBtn
                          icon={Ic.delete}
                          size={15}
                          title="Remove profile"
                          color="var(--err)"
                          onClick={() => setConfirmRemoveId(profile.id)}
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

      <ProfileForm
        form={form}
        title={editingProfile ? `Edit profile: ${editingProfile.label}` : "Add profile"}
        submitLabel={editingProfile ? "Save Changes" : "Add Profile"}
        onSubmit={submitForm}
        onCancel={editingProfile ? cancelEdit : undefined}
      />
    </div>
  );
}
