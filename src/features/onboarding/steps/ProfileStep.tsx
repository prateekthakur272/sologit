import type { ProfileDraft } from "@/features/profiles/useProfileDraft";
import { Btn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { T } from "@/shared/components/text";
import { cx } from "@/shared/lib/css";
import { Platform } from "@/shared/lib/platform";
import { Ic } from "@/shared/theme/icons";
import { LabeledField } from "../LabeledField";
import { StepHeading } from "../StepHeading";
import styles from "./ProfileStep.module.css";

/** Optional first Git profile. */
export function ProfileStep({
  form,
  saved,
  onEdit,
  onSave,
}: {
  form: ProfileDraft;
  saved: boolean;
  onEdit: () => void;
  onSave: () => void;
}) {
  const { draft, errors, touched, valid } = form;
  const edit = (key: "label" | "name" | "email" | "sshKeyPath") => (value: string) => {
    form.set(key)(value);
    onEdit();
  };
  const browseSsh = async () => {
    const picked = await Platform.pickFile("Select SSH Private Key");
    if (picked) edit("sshKeyPath")(picked);
  };
  return (
    <div className={styles.step}>
      <StepHeading
        title="Add a Git Profile (Optional)"
        subtitle="Manage multiple identities (Personal, Work, OSS). SoloGit writes only to each repo's local .git/config and never modifies global ~/.gitconfig."
      />
      <div className={cx("row", styles.fields)}>
        <LabeledField label="LABEL" className={styles.narrow}>
          <Field value={draft.label} onChange={edit("label")} placeholder="Personal" />
          {touched.label && errors.label && <span className={styles.error}>{errors.label}</span>}
        </LabeledField>
        <LabeledField label="USER NAME" className={styles.wide}>
          <Field value={draft.name} onChange={edit("name")} placeholder="Your Name" />
          {touched.name && errors.name && <span className={styles.error}>{errors.name}</span>}
        </LabeledField>
      </div>
      <LabeledField label="EMAIL">
        <Field value={draft.email} onChange={edit("email")} placeholder="you@example.com" />
        {touched.email && errors.email && <span className={styles.error}>{errors.email}</span>}
      </LabeledField>
      <LabeledField label="SSH KEY PATH (OPTIONAL)">
        <div className={cx("row", styles.pathRow)}>
          <div className="grow">
            <Field value={draft.sshKeyPath} onChange={edit("sshKeyPath")} placeholder="~/.ssh/id_ed25519" mono />
          </div>
          <Btn label="Browse…" icon={Ic.folderOpen} onClick={() => void browseSsh()} />
        </div>
        {touched.sshKeyPath && errors.sshKeyPath && <span className={styles.error}>{errors.sshKeyPath}</span>}
      </LabeledField>
      <div className={cx("row", styles.saveRow)}>
        <Btn label={saved ? "Saved" : "Save Profile"} icon={saved ? Ic.check : Ic.add} enabled={valid && !saved} onClick={onSave} />
        {saved && <T text="You can add more profiles anytime in Preferences → Profiles." size={11.5} color="var(--ok)" />}
      </div>
    </div>
  );
}
