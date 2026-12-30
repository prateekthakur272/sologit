import type { ReactNode } from "react";
import { AppConfig } from "@/shared/lib/config";

export const SECTIONS = [
  { label: "General", blurb: `How ${AppConfig.NAME} behaves day to day.` },
  { label: "Appearance", blurb: "Theme, interface size, and diff layout." },
  { label: "Profiles", blurb: "Saved Git identities (Personal, Work, OSS). Assigned per repo via local .git/config." },
  { label: "Shortcuts", blurb: "Keyboard shortcuts. Use Ctrl instead of ⌘ on Windows and Linux." },
  { label: "Data", blurb: `Where ${AppConfig.NAME} keeps its files.` },
] as const;

export type Section = (typeof SECTIONS)[number]["label"];

/** One setting: its wording (which search matches against) and the control that changes it. */
export interface Pref {
  section: Section;
  title: string;
  desc?: string;
  mono?: boolean;
  control: ReactNode;
}
