import { useEffect, useRef, useState } from "react";
import { Btn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { ModalBox } from "@/shared/components/layout";
import { SectionLabel } from "@/shared/components/text";
import { useAppState } from "@/state/context";
import type { Modal } from "@/state/modal";

export function PromptDialog({ modal: m }: { modal: Extract<Modal, { kind: "prompt" }> }) {
  const state = useAppState();
  const [value, setValue] = useState(m.initial);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const submit = () => {
    const v = value.trim();
    if (!v) return;
    state.closeModal();
    m.onOk(v);
  };
  return (
    <ModalBox
      title={m.title}
      onClose={() => state.closeModal()}
      width={440}
      actions={
        <>
          <Btn label="Cancel" onClick={() => state.closeModal()} />
          <Btn label={m.confirm} onClick={submit} primary enabled={value.trim() !== ""} />
        </>
      }
    >
      <SectionLabel text={m.label} />
      <Field value={value} onChange={setValue} inputRef={input} onEnter={submit} />
    </ModalBox>
  );
}
