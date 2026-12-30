import { useEffect, useRef, useState } from "react";
import { Btn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { ModalBox } from "@/shared/components/layout";
import { SectionLabel } from "@/shared/components/text";
import { useUiStore } from "@/state/uiStore";
import type { Modal } from "@/state/modal";

export function PromptDialog({ modal: m }: { modal: Extract<Modal, { kind: "prompt" }> }) {
  const closeModal = useUiStore((s) => s.closeModal);
  const [value, setValue] = useState(m.initial);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const submit = () => {
    const v = value.trim();
    if (!v) return;
    closeModal();
    m.onOk(v);
  };
  return (
    <ModalBox
      title={m.title}
      onClose={closeModal}
      width={440}
      actions={
        <>
          <Btn label="Cancel" onClick={closeModal} />
          <Btn label={m.confirm} onClick={submit} primary enabled={value.trim() !== ""} />
        </>
      }
    >
      <SectionLabel text={m.label} />
      <Field value={value} onChange={setValue} inputRef={input} onEnter={submit} />
    </ModalBox>
  );
}
