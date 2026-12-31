import type { RepoIdentityDto } from "@/ipc/git";
import type { GitProfile, SigningFormat } from "@/shared/lib/model";

export interface ProfileDraftData {
  label: string;
  name: string;
  email: string;
  sshKeyPath: string;
  signingKey: string;
  signingFormat: SigningFormat;
  isDefault: boolean;
}

export interface ProfileValidationErrors {
  label?: string;
  name?: string;
  email?: string;
  sshKeyPath?: string;
  signingKey?: string;
}

export interface ProfileValidationResult {
  valid: boolean;
  errors: ProfileValidationErrors;
}

let seq = 0;

/** Generates a collision-resistant profile ID. */
export function createProfileId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `profile_${crypto.randomUUID()}`;
  }
  return `profile_${Date.now()}_${++seq}`;
}

const hasControlChars = (value: string) => /[\r\n\0]/.test(value);
const hasDisallowedKeyChars = (value: string) => /["`$]/.test(value);

/** Validates an email address with the same rules enforced by Rust core. */
export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return "Email is required.";
  if (hasControlChars(trimmed)) return "Email contains invalid characters.";
  if (/\s/.test(trimmed)) return "Email cannot contain spaces.";
  const parts = trimmed.split("@");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return "Enter a valid email address.";
  const domain = parts[1];
  if (!domain.includes(".") && domain.toLowerCase() !== "localhost") {
    return "Email domain must include a dot (e.g. example.com).";
  }
  return undefined;
}

/** Validates a profile draft against required fields, syntax, and duplicate labels. */
export function validateProfileDraft(
  draft: ProfileDraftData,
  existing: readonly GitProfile[] = [],
  editingId: string | null = null,
): ProfileValidationResult {
  const errors: ProfileValidationErrors = {};
  const label = draft.label.trim();
  const name = draft.name.trim();
  const sshKeyPath = draft.sshKeyPath.trim();
  const signingKey = draft.signingKey.trim();

  if (!label) {
    errors.label = "Label is required.";
  } else if (hasControlChars(label)) {
    errors.label = "Label contains invalid characters.";
  } else if (existing.some((p) => p.id !== editingId && p.label.trim().toLowerCase() === label.toLowerCase())) {
    errors.label = `A profile named “${label}” already exists.`;
  }

  if (!name) {
    errors.name = "User name is required.";
  } else if (hasControlChars(name)) {
    errors.name = "User name contains invalid characters.";
  }

  const emailErr = validateEmail(draft.email);
  if (emailErr) errors.email = emailErr;

  if (sshKeyPath) {
    if (hasControlChars(sshKeyPath) || hasDisallowedKeyChars(sshKeyPath)) {
      errors.sshKeyPath = 'SSH key path cannot contain quotes, "$", "`", or newlines.';
    }
  }

  if (signingKey) {
    if (hasControlChars(signingKey)) {
      errors.signingKey = "Signing key contains invalid characters.";
    } else if (draft.signingFormat === "ssh" && hasDisallowedKeyChars(signingKey)) {
      errors.signingKey = 'Signing key path cannot contain quotes, "$", or "`".';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** Extracts the key file path from a `core.sshCommand` like `ssh -i '/path/key' -o IdentitiesOnly=yes`. */
export function extractSshKeyPath(sshCommand: string): string {
  const trimmed = sshCommand.trim();
  if (!trimmed) return "";
  const single = trimmed.match(/-i\s+'((?:[^']|'\\'')*)'/);
  if (single) return single[1].replace(/'\\''/g, "'");
  const dbl = trimmed.match(/-i\s+"([^"]+)"/);
  if (dbl) return dbl[1];
  const bare = trimmed.match(/-i\s+(\S+)/);
  return bare ? bare[1] : "";
}

/** Compares a profile's key path to a path read from `core.sshCommand`, normalizing `~` suffixes and slashes. */
function keyPathsMatch(expected: string, actual: string): boolean {
  const norm = (s: string) => s.trim().replace(/\\/g, "/");
  const a = norm(expected);
  const b = norm(actual);
  if (a === b) return true;
  if (a.startsWith("~/")) return b.endsWith(a.slice(1));
  if (b.startsWith("~/")) return a.endsWith(b.slice(1));
  return false;
}

/** Returns true if the repository's effective Git identity matches the given profile. */
export function identityMatchesProfile(identity: RepoIdentityDto | null, profile: GitProfile): boolean {
  if (!identity) return false;
  if (identity.name.trim() !== profile.name.trim()) return false;
  if (identity.email.trim().toLowerCase() !== profile.email.trim().toLowerCase()) return false;

  const expectedSsh = profile.sshKeyPath.trim();
  const actualSsh = extractSshKeyPath(identity.sshCommand);
  if (expectedSsh) {
    if (!actualSsh || !keyPathsMatch(expectedSsh, actualSsh)) return false;
  } else if (actualSsh) {
    return false;
  }

  const expectedSign = (profile.signingKey ?? "").trim();
  if (expectedSign) {
    const expectedFmt = profile.signingFormat ?? "openpgp";
    if (!identity.gpgSign) return false;
    if (!keyPathsMatch(expectedSign, identity.signingKey)) return false;
    const actualFmt = identity.gpgFormat.trim().toLowerCase() || "openpgp";
    if (actualFmt !== expectedFmt) return false;
  } else if (identity.gpgSign && identity.signingKey.trim()) {
    return false;
  }

  return true;
}

export type ProfileStatus = "matched" | "drifted" | "unassigned";

/** Determines whether the open repo's assigned profile matches `.git/config`, has drifted, or is unassigned. */
export function getRepoProfileStatus(identity: RepoIdentityDto | null, assigned: GitProfile | null): ProfileStatus {
  if (!assigned) return "unassigned";
  return identityMatchesProfile(identity, assigned) ? "matched" : "drifted";
}

/** Builds a profile draft from an existing profile (for editing). */
export function draftFromProfile(profile: GitProfile): ProfileDraftData {
  return {
    label: profile.label,
    name: profile.name,
    email: profile.email,
    sshKeyPath: profile.sshKeyPath,
    signingKey: profile.signingKey ?? "",
    signingFormat: profile.signingFormat ?? "openpgp",
    isDefault: !!profile.isDefault,
  };
}

/** Builds a profile draft pre-populated from the active repository's effective Git config. */
export function draftFromIdentity(identity: RepoIdentityDto, label = "Imported"): ProfileDraftData {
  const signingKey = identity.signingKey.trim();
  const fmt: SigningFormat = identity.gpgFormat.trim().toLowerCase() === "ssh" ? "ssh" : "openpgp";
  return {
    label,
    name: identity.name.trim(),
    email: identity.email.trim(),
    sshKeyPath: extractSshKeyPath(identity.sshCommand),
    signingKey,
    signingFormat: fmt,
    isDefault: false,
  };
}

/** Counts how many saved repositories are assigned to each profile ID. */
export function countReposByProfile(repoProfiles: Readonly<Record<string, string>>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const pid of Object.values(repoProfiles)) {
    counts[pid] = (counts[pid] ?? 0) + 1;
  }
  return counts;
}
