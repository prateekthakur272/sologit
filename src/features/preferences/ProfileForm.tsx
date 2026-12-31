import { useEffect, useState } from "react";
import type { ProfileDraft } from "@/features/profiles/useProfileDraft";
import * as git from "@/ipc/git";
import { Btn, LabeledCheck } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { Segmented } from "@/shared/components/segmented";
import { cx } from "@/shared/lib/css";
import type { SigningFormat } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import styles from "./ProfileForm.module.css";

function useKeyFileCheck(path: string, enabled: boolean) {
  const trimmed = path.trim();
  const [status, setStatus] = useState<"idle" | "found" | "missing">("idle");

  useEffect(() => {
    if (!enabled || !trimmed) {
      setStatus("idle");
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      git
        .checkKeyFile(trimmed)
        .then((exists) => {
          if (!cancelled) setStatus(exists ? "found" : "missing");
        })
        .catch(() => {
          if (!cancelled) setStatus("idle");
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmed, enabled]);

  return status;
}

const SIGNING_OPTIONS = ["OpenPGP (GPG)", "SSH Key"];
const formatToLabel = (f: SigningFormat) => (f === "ssh" ? "SSH Key" : "OpenPGP (GPG)");
const labelToFormat = (l: string): SigningFormat => (l === "SSH Key" ? "ssh" : "openpgp");

export function ProfileForm({
  form,
  title,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  form: ProfileDraft;
  title: string;
  submitLabel: string;
  onSubmit: () => void;
  onCancel?: () => void;
}) {
  const { draft, errors, touched, valid, set, setSigningFormat, setIsDefault } = form;
  const sshStatus = useKeyFileCheck(draft.sshKeyPath, true);
  const signingFileStatus = useKeyFileCheck(draft.signingKey, draft.signingFormat === "ssh");

  const browse = async (titleText: string, onPick: (path: string) => void) => {
    const picked = await Platform.pickFile(titleText);
    if (picked) onPick(picked);
  };

  const handleSubmit = () => {
    if (!valid) {
      form.touchAll();
      return;
    }
    onSubmit();
  };

  return (
    <div className={cx("col", styles.card)}>
      <div className={cx("row", styles.header)}>
        <span className={styles.title}>{title}</span>
        {onCancel && <Btn label="Cancel" onClick={onCancel} />}
      </div>

      <div className={styles.grid}>
        <label className={cx("col", styles.field)}>
          <span className={styles.label}>Label</span>
          <Field value={draft.label} onChange={set("label")} placeholder="e.g. Work, Personal, OSS" />
          {touched.label && errors.label && <span className={styles.error}>{errors.label}</span>}
        </label>

        <label className={cx("col", styles.field)}>
          <span className={styles.label}>User name</span>
          <Field value={draft.name} onChange={set("name")} placeholder="Your Name" />
          {touched.name && errors.name && <span className={styles.error}>{errors.name}</span>}
        </label>
      </div>

      <label className={cx("col", styles.field)}>
        <span className={styles.label}>Email</span>
        <Field value={draft.email} onChange={set("email")} placeholder="you@company.com" />
        {touched.email && errors.email && <span className={styles.error}>{errors.email}</span>}
      </label>

      <div className={cx("col", styles.field)}>
        <div className={cx("row", styles.labelRow)}>
          <span className={styles.label}>SSH key path (optional)</span>
          {sshStatus === "found" && (
            <span className={cx("row", styles.statusOk)}>
              <Ico icon={Ic.checkCircle} size={12} tint="var(--ok)" />
              Key file found
            </span>
          )}
          {sshStatus === "missing" && (
            <span className={cx("row", styles.statusWarn)}>
              <Ico icon={Ic.warning} size={12} tint="var(--warn)" />
              File not found
            </span>
          )}
        </div>
        <div className={cx("row", styles.pathRow)}>
          <div className="grow">
            <Field value={draft.sshKeyPath} onChange={set("sshKeyPath")} placeholder="~/.ssh/id_ed25519" mono />
          </div>
          <Btn label="Browse…" icon={Ic.folderOpen} onClick={() => void browse("Select SSH Private Key", set("sshKeyPath"))} />
        </div>
        {touched.sshKeyPath && errors.sshKeyPath && <span className={styles.error}>{errors.sshKeyPath}</span>}
      </div>

      <div className={cx("col", styles.field)}>
        <div className={cx("row", styles.labelRow)}>
          <span className={styles.label}>Commit signing (optional)</span>
          <Segmented
            options={SIGNING_OPTIONS}
            selected={formatToLabel(draft.signingFormat)}
            onSelect={(v) => setSigningFormat(labelToFormat(v))}
          />
        </div>
        <div className={cx("row", styles.pathRow)}>
          <div className="grow">
            <Field
              value={draft.signingKey}
              onChange={set("signingKey")}
              placeholder={draft.signingFormat === "ssh" ? "~/.ssh/id_ed25519.pub" : "GPG key ID or fingerprint"}
              mono
            />
          </div>
          {draft.signingFormat === "ssh" && (
            <Btn label="Browse…" icon={Ic.folderOpen} onClick={() => void browse("Select SSH Signing Key", set("signingKey"))} />
          )}
        </div>
        {draft.signingFormat === "ssh" && signingFileStatus === "found" && (
          <span className={cx("row", styles.statusOk)}>
            <Ico icon={Ic.checkCircle} size={12} tint="var(--ok)" />
            Signing key file found
          </span>
        )}
        {draft.signingFormat === "ssh" && signingFileStatus === "missing" && (
          <span className={cx("row", styles.statusWarn)}>
            <Ico icon={Ic.warning} size={12} tint="var(--warn)" />
            Signing key file not found
          </span>
        )}
        {touched.signingKey && errors.signingKey && <span className={styles.error}>{errors.signingKey}</span>}
      </div>

      <div className={cx("row", styles.footer)}>
        <LabeledCheck label="Set as default profile" checked={draft.isDefault} onChange={setIsDefault} />
        <Btn label={submitLabel} primary icon={onCancel ? Ic.save : Ic.add} onClick={handleSubmit} />
      </div>
    </div>
  );
}
