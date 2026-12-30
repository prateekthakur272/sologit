import { useState } from "react";
import { Caption, DropButton, SidePane } from "@/shared/components/dropdown";
import { Ic } from "@/shared/theme/icons";
import { selectActiveRepo, useAppStore } from "@/state/appStore";
import { useRepoStore } from "@/state/repoStore";
import { RepoPopover } from "./RepoPopover";

/** "Current Repository" button + searchable side pane. */
export function RepoDropdown() {
  const snapshotName = useRepoStore((s) => s.snapshot?.info.name);
  const activeRepoName = useAppStore((s) => selectActiveRepo(s)?.name);
  const [open, setOpen] = useState(false);
  const name = snapshotName ?? activeRepoName ?? "Select Repository";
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
