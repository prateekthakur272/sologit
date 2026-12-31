import { useState } from "react";
import { Btn, LabeledCheck } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { ModalBox } from "@/shared/components/layout";
import { cx } from "@/shared/lib/css";
import { Ic } from "@/shared/theme/icons";
import { useGitHubStore } from "@/state/githubStore";
import { useRepoStore } from "@/state/repoStore";
import { useUiStore } from "@/state/uiStore";
import styles from "./CreatePrDialog.module.css";

/** Modal for opening a new GitHub pull request from the current branch. */
export function CreatePrDialog() {
  const branches = useRepoStore((s) => s.snapshot?.branches ?? []);
  const currentBranch = useRepoStore((s) => s.snapshot?.info.headName ?? "");
  const createPr = useGitHubStore((s) => s.createPr);
  const prsError = useGitHubStore((s) => s.prsError);
  const closeModal = useUiStore((s) => s.closeModal);
  const showToast = useUiStore((s) => s.showToast);

  const localBranches = branches.filter((b) => !b.isRemote).map((b) => b.name);
  const defaultBase = localBranches.includes("main") ? "main" : localBranches.includes("master") ? "master" : (localBranches[0] ?? "main");

  const [title, setTitle] = useState(currentBranch ? currentBranch.replace(/[-_/]+/g, " ") : "");
  const [body, setBody] = useState("");
  const [head, setHead] = useState(currentBranch);
  const [base, setBase] = useState(defaultBase);
  const [draft, setDraft] = useState(false);
  const [busy, setBusy] = useState(false);

  const valid = Boolean(title.trim() && head.trim() && base.trim() && head.trim() !== base.trim());

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    const created = await createPr({ title: title.trim(), body, head: head.trim(), base: base.trim(), draft });
    setBusy(false);
    if (created) {
      showToast(`Created PR #${created.number}: ${created.title}`, { tone: "success" });
      closeModal();
    }
  };

  return (
    <ModalBox
      title="Create Pull Request"
      onClose={closeModal}
      width={540}
      actions={
        <>
          <LabeledCheck label="Draft PR" checked={draft} onChange={setDraft} />
          <div className="grow" />
          <Btn label="Cancel" onClick={closeModal} />
          <Btn label={busy ? "Creating…" : "Create PR"} primary icon={Ic.add} enabled={valid && !busy} onClick={() => void submit()} />
        </>
      }
    >
      <div className={cx("col", styles.form)}>
        <div className={styles.branches}>
          <label className={cx("col", styles.field)}>
            <span className={styles.label}>Base branch</span>
            <Field value={base} onChange={setBase} placeholder="main" mono />
          </label>
          <label className={cx("col", styles.field)}>
            <span className={styles.label}>Head branch</span>
            <Field value={head} onChange={setHead} placeholder="feature/my-change" mono />
          </label>
        </div>
        <label className={cx("col", styles.field)}>
          <span className={styles.label}>Title</span>
          <Field value={title} onChange={setTitle} placeholder="Summarize your changes" autoFocus />
        </label>
        <label className={cx("col", styles.field)}>
          <span className={styles.label}>Description (optional)</span>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="What changed and why?"
            className={styles.textarea}
            rows={5}
          />
        </label>
        {head.trim() && head.trim() === base.trim() && <span className={styles.error}>Head and base branches must differ.</span>}
        {prsError && <span className={styles.error}>{prsError}</span>}
      </div>
    </ModalBox>
  );
}
