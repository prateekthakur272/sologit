/** The dialog currently shown. */
export type Modal =
  | { kind: "prompt"; title: string; initial: string; label: string; confirm: string; onOk: (value: string) => void }
  | { kind: "confirm"; title: string; message: string; confirm: string; onOk: () => void }
  | { kind: "settings" }
  | { kind: "about" }
  | { kind: "developer" }
  | { kind: "palette" }
  | { kind: "updateAvailable"; version: string }
  | { kind: "installGit" }
  | { kind: "onboarding" }
  | { kind: "largeFiles" }
  | { kind: "cloneGitHub" }
  | { kind: "createPr" };
