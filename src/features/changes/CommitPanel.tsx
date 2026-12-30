import { useState } from "react";
import { Btn, LabeledCheck } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { T } from "@/shared/components/text";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";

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
    <div className="col shrink0" style={{ gap: 8, padding: 10, background: "var(--panel)", boxShadow: "inset 0 1px 0 var(--border)" }}>
      {error !== null && (
        <div className="row" style={{ gap: 6, padding: "6px 10px", borderRadius: 5, background: alpha("var(--err)", 0.14), border: `1px solid ${alpha("var(--err)", 0.4)}` }}>
          <Ico icon={Ic.error} tint="var(--err)" size={14} />
          <div className="grow">
            <T text={error} color="var(--err)" size={11.5} maxLines={2} ellipsis />
          </div>
        </div>
      )}
      <Field value={subject} onChange={setSubject} placeholder="Commit summary (required)" onEnter={canCommit ? submit : undefined} />
      <label className="shrink0" style={{ display: "block", height: 54, padding: "6px 8px", borderRadius: 5, cursor: "text", background: "var(--field)", boxShadow: "inset 0 0 0 1px var(--border)" }}>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Extended description (optional)"
          spellCheck={false}
          style={{ display: "block", width: "100%", height: "100%", resize: "none", color: "var(--text)", fontSize: ts(12.5), lineHeight: 1.5, letterSpacing: 0.5 }}
        />
      </label>
      <div className="row">
        <LabeledCheck label="Amend HEAD" checked={amend} onChange={setAmend} />
        <div className="grow" />
        {onUndoLastCommit && <Btn label="Undo" enabled={!mutating} onClick={onUndoLastCommit} />}
      </div>
      <div className="row" style={{ gap: 8 }}>
        <div className="grow">
          <T text={stagedCount === 0 && !amend ? "Stage files to commit" : `${stagedCount} staged`} size={11.5} color="var(--muted)" maxLines={1} ellipsis />
        </div>
        <Btn label={amend ? "Amend" : "Commit"} icon={Ic.commit} primary enabled={canCommit} onClick={submit} />
      </div>
    </div>
  );
}
