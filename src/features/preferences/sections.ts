import type { ReactNode } from "react";
import { AppConfig } from "@/shared/lib/config";
import { Ic, type IconData } from "@/shared/theme/icons";

export const SECTIONS = [
  { label: "General", icon: Ic.settings, blurb: `How ${AppConfig.NAME} behaves day to day.` },
  { label: "Appearance", icon: Ic.light, blurb: "Theme, interface size, and diff layout." },
  { label: "Profiles", icon: Ic.tag, blurb: "Saved Git identities (Personal, Work, OSS). Assigned per repo via local .git/config." },
  { label: "GitHub", icon: Ic.gitHub, blurb: "Optional GitHub integration. Tokens are stored in your OS keychain, never in ~/.sologit." },
  { label: "Shortcuts", icon: Ic.command, blurb: "Keyboard shortcuts. Use Ctrl instead of ⌘ on Windows and Linux." },
  { label: "Data", icon: Ic.folder, blurb: `Where ${AppConfig.NAME} keeps its files.` },
] as const satisfies readonly { label: string; icon: IconData; blurb: string }[];

export type Section = (typeof SECTIONS)[number]["label"];

/** One setting: its wording (which search matches against) and the control that changes it. */
export interface Pref {
  section: Section;
  title: string;
  desc?: string;
  mono?: boolean;
  control: ReactNode;
}
