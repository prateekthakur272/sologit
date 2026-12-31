import { useMemo, useState } from "react";
import type { GitProfile, SigningFormat } from "@/shared/lib/model";
import { type ProfileDraftData, validateProfileDraft } from "./profileUtils";

const EMPTY: ProfileDraftData = {
  label: "",
  name: "",
  email: "",
  sshKeyPath: "",
  signingKey: "",
  signingFormat: "openpgp",
  isDefault: false,
};

export interface ProfileDraftOptions {
  existing?: readonly GitProfile[];
  editingId?: string | null;
}

/** Form state and inline validation for a Git profile being created or edited. */
export function useProfileDraft(initial: Partial<ProfileDraftData> = {}, options: ProfileDraftOptions = {}) {
  const [draft, setDraft] = useState<ProfileDraftData>({ ...EMPTY, ...initial });
  const [touched, setTouched] = useState<Partial<Record<keyof ProfileDraftData, boolean>>>({});

  const validation = useMemo(
    () => validateProfileDraft(draft, options.existing ?? [], options.editingId ?? null),
    [draft, options.existing, options.editingId],
  );

  const set = (key: keyof ProfileDraftData) => (value: string) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setTouched((t) => (t[key] ? t : { ...t, [key]: true }));
  };

  const setSigningFormat = (signingFormat: SigningFormat) => {
    setDraft((d) => ({ ...d, signingFormat }));
  };

  const setIsDefault = (isDefault: boolean) => {
    setDraft((d) => ({ ...d, isDefault }));
  };

  const touchAll = () => {
    setTouched({ label: true, name: true, email: true, sshKeyPath: true, signingKey: true });
  };

  const load = (next: Partial<ProfileDraftData>) => {
    setDraft({ ...EMPTY, ...next });
    setTouched({});
  };

  return {
    draft,
    touched,
    errors: validation.errors,
    valid: validation.valid,
    set,
    setSigningFormat,
    setIsDefault,
    touchAll,
    load,
    build: (id: string): GitProfile => {
      const signingKey = draft.signingKey.trim();
      return {
        id,
        label: draft.label.trim(),
        name: draft.name.trim(),
        email: draft.email.trim(),
        sshKeyPath: draft.sshKeyPath.trim(),
        ...(signingKey ? { signingKey, signingFormat: draft.signingFormat } : {}),
        ...(draft.isDefault ? { isDefault: true } : {}),
      };
    },
    clear: () => {
      setDraft(EMPTY);
      setTouched({});
    },
  };
}

export type ProfileDraft = ReturnType<typeof useProfileDraft>;
