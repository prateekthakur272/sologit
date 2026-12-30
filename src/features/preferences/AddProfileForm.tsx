import type { ProfileDraft } from "@/features/profiles/useProfileDraft";
import { Btn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { cx } from "@/shared/lib/css";
import styles from "./AddProfileForm.module.css";

export function AddProfileForm({ form, onAdd }: { form: ProfileDraft; onAdd: () => void }) {
  const { draft, set, valid } = form;
  return (
    <div className={cx("col shrink0", styles.form)}>
      <Field value={draft.label} onChange={set("label")} placeholder="Label (e.g. Work)" />
      <Field value={draft.name} onChange={set("name")} placeholder="user.name" />
      <Field value={draft.email} onChange={set("email")} placeholder="user.email" />
      <div className={cx("row", styles.sshRow)}>
        <div className="grow">
          <Field value={draft.sshKeyPath} onChange={set("sshKeyPath")} placeholder="SSH key path (optional)" />
        </div>
        <Btn label="Add" primary enabled={valid} onClick={onAdd} />
      </div>
    </div>
  );
}
