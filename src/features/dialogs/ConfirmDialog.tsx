import { Btn } from "@/shared/components/buttons";
import { ModalBox } from "@/shared/components/layout";
import { T } from "@/shared/components/text";
import { useUiStore } from "@/state/uiStore";
import type { Modal } from "@/state/modal";

export function ConfirmDialog({ modal: m }: { modal: Extract<Modal, { kind: "confirm" }> }) {
  const closeModal = useUiStore((s) => s.closeModal);
  return (
    <ModalBox
      title={m.title}
      onClose={closeModal}
      width={420}
      actions={
        <>
          <Btn label="Cancel" onClick={closeModal} />
          <Btn
            label={m.confirm}
            primary
            onClick={() => {
              closeModal();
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
