import { useState } from "react";
import { Btn, LabeledCheck } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { T } from "@/shared/components/text";
import { Ic } from "@/shared/theme/icons";
import { CommitBody } from "./CommitBody";
import { CommitError } from "./CommitError";
import { cx } from "@/shared/lib/css";
import styles from "./CommitPanel.module.css";

export interface CommitPanelProps {
  stagedCount: number;
  mutating: boolean;
  error: string | null;
  onCommit: (args: { subject: string; body: string; amend: boolean }) => Promise<boolean>;
  onUndoLastCommit?: (() => void) | null;
}

/** Pinned commit / amend composer anchored below the diff viewer. */
export function CommitPanel({ stagedCount, mutating, error, onCommit, onUndoLastCommit }: CommitPanelProps) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [amend, setAmend] = useState(false);
  const canCommit = !mutating && subject.trim() !== "" && (stagedCount > 0 || amend);

  const submit = async () => {
    if (await onCommit({ subject, body, amend })) {
      setSubject("");
      setBody("");
      setAmend(false);
    }
  };

  return (
    <div className={cx("col shrink0", styles.panel)}>
      {error !== null && <CommitError message={error} />}
      <Field value={subject} onChange={setSubject} placeholder="Commit summary (required)" onEnter={canCommit ? submit : undefined} />
      <CommitBody value={body} onChange={setBody} />
      <div className="row">
        <LabeledCheck label="Amend HEAD" checked={amend} onChange={setAmend} />
        <div className="grow" />
        {onUndoLastCommit && <Btn label="Undo" enabled={!mutating} onClick={onUndoLastCommit} />}
      </div>
      <div className={cx("row", styles.actions)}>
        <div className="grow">
          <T
            text={stagedCount === 0 && !amend ? "Stage files to commit" : `${stagedCount} staged`}
            size={11.5}
            color="var(--muted)"
            maxLines={1}
            ellipsis
          />
        </div>
        <Btn label={amend ? "Amend" : "Commit"} icon={Ic.commit} primary enabled={canCommit} onClick={submit} />
      </div>
    </div>
  );
}
