import { useState } from "react";
import { Caption, DropButton, SidePane } from "@/shared/components/dropdown";
import { Ic } from "@/shared/theme/icons";
import { useAppState, useRepo } from "@/state/context";
import { RepoPopover } from "./RepoPopover";

/** "Current Repository" button + searchable side pane. */
export function RepoDropdown() {
  const state = useAppState();
  const repo = useRepo();
  const [open, setOpen] = useState(false);
  const name = repo.snapshot?.info.name ?? state.activeRepo?.name ?? "Select Repository";
  const close = () => setOpen(false);
  return (
    <>
      <DropButton
        icon={Ic.folder}
        iconTint="var(--accent)"
        top={<Caption text="Current Repository" />}
        name={name}
        onClick={() => setOpen(true)}
      />
      <SidePane open={open} title="Repositories" onClose={close}>
        <RepoPopover onClose={close} />
      </SidePane>
    </>
  );
}
