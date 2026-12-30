import { useState } from "react";
import type { GitProfile } from "@/shared/lib/model";

type Draft = Omit<GitProfile, "id">;

const EMPTY: Draft = { label: "", name: "", email: "", sshKeyPath: "" };

/** Form state for a Git profile being typed in. */
export function useProfileDraft(initial: Partial<Draft> = {}) {
  const [draft, setDraft] = useState<Draft>({ ...EMPTY, ...initial });
  return {
    draft,
    set: (key: keyof Draft) => (value: string) => setDraft((d) => ({ ...d, [key]: value })),
    /** Label, name and email are required; the SSH key is optional. */
    valid: !!(draft.label.trim() && draft.name.trim() && draft.email.trim()),
    build: (id: string): GitProfile => ({
      id,
      label: draft.label.trim(),
      name: draft.name.trim(),
      email: draft.email.trim(),
      sshKeyPath: draft.sshKeyPath.trim(),
    }),
    clear: () => setDraft(EMPTY),
  };
}

export type ProfileDraft = ReturnType<typeof useProfileDraft>;
