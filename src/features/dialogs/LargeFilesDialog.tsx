import { useEffect, useState } from "react";
import { promptPurgePath } from "@/features/actions/maintenance";
import type { LargeFileEntryDto } from "@/ipc/git";
import { Btn } from "@/shared/components/buttons";
import { ModalBox } from "@/shared/components/layout";
import { T } from "@/shared/components/text";
import { useAppState, useRepo } from "@/state/context";
import { LargeFileRow } from "./LargeFileRow";
import styles from "./LargeFilesDialog.module.css";

export function LargeFilesDialog() {
  const state = useAppState();
  const repo = useRepo();
  const [entries, setEntries] = useState<LargeFileEntryDto[] | null>(null);
  useEffect(() => {
    let live = true;
    void repo.findLargeFiles(25).then((l) => live && setEntries(l));
    return () => {
      live = false;
    };
  }, [repo]);
  const note = (text: string) => (
    <div className={styles.note}>
      <T text={text} color="var(--muted)" align="center" />
    </div>
  );
  return (
    <ModalBox
      title="Largest Files in History"
      onClose={() => state.closeModal()}
      width={560}
      actions={<Btn label="Close" onClick={() => state.closeModal()} />}
    >
      {entries === null ? (
        note("Scanning repository history…")
      ) : !entries.length ? (
        note("No blobs found in history.")
      ) : (
        <div className={styles.list}>
          {entries.map((entry) => (
            <LargeFileRow
              key={entry.oid + entry.path}
              entry={entry}
              onPurge={() => {
                state.closeModal();
                promptPurgePath(state, repo, entry.path);
              }}
            />
          ))}
        </div>
      )}
    </ModalBox>
  );
}
