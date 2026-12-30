import type { ProfileDraft } from "@/features/profiles/useProfileDraft";
import { Btn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { T } from "@/shared/components/text";
import { Ic } from "@/shared/theme/icons";
import { LabeledField } from "../LabeledField";
import { StepHeading } from "../StepHeading";
import { cx } from "@/shared/lib/css";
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
  const { draft, valid } = form;
  const edit = (key: keyof typeof draft) => (value: string) => {
    form.set(key)(value);
    onEdit();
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
        </LabeledField>
        <LabeledField label="USER NAME" className={styles.wide}>
          <Field value={draft.name} onChange={edit("name")} placeholder="Your Name" />
        </LabeledField>
      </div>
      <LabeledField label="EMAIL">
        <Field value={draft.email} onChange={edit("email")} placeholder="you@example.com" />
      </LabeledField>
      <LabeledField label="SSH KEY PATH (OPTIONAL)">
        <Field value={draft.sshKeyPath} onChange={edit("sshKeyPath")} placeholder="~/.ssh/id_ed25519" mono />
      </LabeledField>
      <div className={cx("row", styles.saveRow)}>
        <Btn label={saved ? "Saved" : "Save Profile"} icon={saved ? Ic.check : Ic.add} enabled={valid && !saved} onClick={onSave} />
        {saved && <T text="You can add more profiles anytime in Preferences → Profiles." size={11.5} color="var(--ok)" />}
      </div>
    </div>
  );
}
