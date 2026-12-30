import { Btn } from "@/shared/components/buttons";
import { ModalBox } from "@/shared/components/layout";
import { T } from "@/shared/components/text";
import { useAppState } from "@/state/context";
import type { Modal } from "@/state/modal";

export function ConfirmDialog({ modal: m }: { modal: Extract<Modal, { kind: "confirm" }> }) {
  const state = useAppState();
  return (
    <ModalBox
      title={m.title}
      onClose={() => state.closeModal()}
      width={420}
      actions={
        <>
          <Btn label="Cancel" onClick={() => state.closeModal()} />
          <Btn
            label={m.confirm}
            primary
            onClick={() => {
              state.closeModal();
              m.onOk();
            }}
          />
        </>
      }
    >
      <T text={m.message} />
    </ModalBox>
  );
}
