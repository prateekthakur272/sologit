import { type ReactNode, useEffect, useState } from "react";
import { Btn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { ModalBox } from "@/shared/components/layout";
import { Clickable, useHover } from "@/shared/components/modifiers";
import { Segmented } from "@/shared/components/segmented";
import { SectionLabel, T } from "@/shared/components/text";
import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { DEFAULT_SETTINGS, THEME_MODES } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { alpha } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";

const SECTIONS = [
  { label: "General", blurb: `How ${AppConfig.NAME} behaves day to day.` },
  { label: "Appearance", blurb: "Theme, interface size, and diff layout." },
  { label: "Profiles", blurb: "Saved Git identities (Personal, Work, OSS). Assigned per repo via local .git/config." },
  { label: "Shortcuts", blurb: "Keyboard shortcuts. Use Ctrl instead of ⌘ on Windows and Linux." },
  { label: "Data", blurb: `Where ${AppConfig.NAME} keeps its files.` },
] as const;

type Section = (typeof SECTIONS)[number]["label"];

interface Pref {
  section: Section;
  title: string;
  desc?: string;
  mono?: boolean;
  control: ReactNode;
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <Clickable onClick={() => onChange(!on)} pointer radius={11} className="shrink0" role="switch" aria-checked={on}>
      <div
        className="row"
        style={{ width: 38, height: 22, padding: 3, justifyContent: on ? "flex-end" : "flex-start", borderRadius: 11, background: on ? "var(--accent)" : "var(--border)" }}
      >
        <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#ffffff" }} />
      </div>
    </Clickable>
  );
}

function NavItem({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  const [hov, bind] = useHover();
  return (
    <Clickable onClick={onClick} pointer radius={7}>
      <div {...bind} style={{ padding: "8px 12px", borderRadius: 7, background: selected ? alpha("var(--accent)", 0.16) : hov ? "var(--hover)" : "transparent" }}>
        <T text={label} color={selected ? "var(--accent)" : "var(--text)"} weight={selected ? 600 : undefined} />
      </div>
    </Clickable>
  );
}

/** App-level preferences with left navigation rail and live search. */
export function PreferencesDialog({ state }: { state: AppState }) {
  const [section, setSection] = useState<Section>(() => SECTIONS.find((s) => s.label === state.prefsSection)?.label ?? "General");
  const [query, setQuery] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newSshKey, setNewSshKey] = useState("");

  useEffect(() => {
    state.prefsSection = null;
  }, [state]);

  const s = state.settings;
  const systemDark = document.documentElement.dataset.theme !== "light";
  const dataDir = AppMetadata.host.dataDir;

  const prefs: Pref[] = [
    {
      section: "General",
      title: "Auto-fetch in background",
      control: <Toggle on={s.autoFetch} onChange={(v) => state.updateSettings({ autoFetch: v })} />,
      desc: "Periodically fetch updates from remotes when a repository is active.",
    },
    {
      section: "General",
      title: "Show line numbers in diff",
      control: <Toggle on={s.showLineNumbers} onChange={(v) => state.updateSettings({ showLineNumbers: v })} />,
      desc: "Display old and new line numbers alongside diff hunks.",
    },
    {
      section: "Appearance",
      title: "Theme",
      control: (
        <Segmented
          options={THEME_MODES.map((m) => m.label)}
          selected={THEME_MODES.find((m) => m.id === s.theme)!.label}
          onSelect={(l) => state.updateSettings({ theme: THEME_MODES.find((m) => m.label === l)!.id })}
        />
      ),
      desc:
        s.theme === "system"
          ? `Follows your operating system's light / dark setting (currently ${systemDark ? "dark" : "light"}).`
          : "Light or dark interface, or follow the operating system.",
    },
    {
      section: "Appearance",
      title: "Interface size",
      control: (
        <div className="row shrink0" style={{ gap: 8 }}>
          <Btn label="−" onClick={() => state.zoom(-1)} enabled={s.fontSize > 10} />
          <div style={{ width: 48 }}>
            <T text={`${Math.trunc((s.fontSize * 100) / 13)}%`} mono weight={600} softWrap={false} />
          </div>
          <Btn label="+" onClick={() => state.zoom(1)} enabled={s.fontSize < 20} />
          {s.fontSize !== 13 && (
            <Clickable onClick={() => state.zoom(0)} pointer>
              <div style={{ padding: 4 }}>
                <T text="Reset" color="var(--accent)" size={12} />
              </div>
            </Clickable>
          )}
        </div>
      ),
      desc: "Scales text and controls (also ⌘+ and ⌘−).",
    },
    {
      section: "Appearance",
      title: "Diff layout",
      control: (
        <Segmented
          options={["Side by side", "Unified"]}
          selected={s.diffSideBySide ? "Side by side" : "Unified"}
          onSelect={(v) => state.updateSettings({ diffSideBySide: v === "Side by side" })}
        />
      ),
      desc: "Display file diffs in two columns or inline.",
    },
    ...state.profiles.map(
      (prof): Pref => ({
        section: "Profiles",
        title: `${prof.label}  (${prof.name})`,
        control: <Btn label="Remove" danger onClick={() => state.removeProfile(prof.id)} />,
        desc: prof.sshKeyPath ? `${prof.email}  ·  SSH: ${prof.sshKeyPath}` : prof.email,
      }),
    ),
    {
      section: "Profiles",
      title: "Add profile",
      control: (
        <div className="col shrink0" style={{ width: 300, gap: 6 }}>
          <Field value={newLabel} onChange={setNewLabel} placeholder="Label (e.g. Work)" />
          <Field value={newName} onChange={setNewName} placeholder="user.name" />
          <Field value={newEmail} onChange={setNewEmail} placeholder="user.email" />
          <div className="row" style={{ gap: 6 }}>
            <div className="grow">
              <Field value={newSshKey} onChange={setNewSshKey} placeholder="SSH key path (optional)" />
            </div>
            <Btn
              label="Add"
              primary
              enabled={!!(newLabel.trim() && newName.trim() && newEmail.trim())}
              onClick={() => {
                state.addProfile({
                  id: `${Date.now() * 1000}`,
                  label: newLabel.trim(),
                  name: newName.trim(),
                  email: newEmail.trim(),
                  sshKeyPath: newSshKey.trim(),
                });
                setNewLabel("");
                setNewName("");
                setNewEmail("");
                setNewSshKey("");
              }}
            />
          </div>
        </div>
      ),
      desc: "Stored locally in ~/.sologit/profiles.json.",
    },
    ...[
      ["Command palette", "⌘K"],
      ["Open repository", "⌘O"],
      ["Close repository", "⌘W"],
      ["Show / hide sidebar", "⌘B"],
      ["Zoom in / out / reset", "⌘+  ⌘−  ⌘0"],
      ["Preferences", "⌘,"],
    ].map(
      ([what, keys]): Pref => ({
        section: "Shortcuts",
        title: what,
        control: (
          <div className="shrink0" style={{ padding: "3px 8px", borderRadius: 5, background: "var(--bg)", boxShadow: "inset 0 0 0 1px var(--border)" }}>
            <T text={keys} mono size={12} softWrap={false} />
          </div>
        ),
      }),
    ),
    {
      section: "Data",
      title: "Storage location",
      control: <Btn label={Platform.revealLabel} onClick={() => void Platform.reveal(dataDir)} />,
      desc: dataDir,
      mono: true,
    },
    {
      section: "Data",
      title: "Reset preferences",
      control: !confirmReset ? (
        <Btn label="Reset…" onClick={() => setConfirmReset(true)} />
      ) : (
        <div className="row shrink0" style={{ gap: 8 }}>
          <T text="Are you sure?" color="var(--err)" size={12} softWrap={false} />
          <Btn label="Cancel" onClick={() => setConfirmReset(false)} />
          <Btn
            label="Reset"
            danger
            onClick={() => {
              state.updateSettings({ ...DEFAULT_SETTINGS });
              setConfirmReset(false);
              state.showToast("Preferences reset to defaults");
            }}
          />
        </div>
      ),
      desc: "Restore every setting to its default. Your saved repositories are not touched.",
    },
  ];

  const q = query.trim();
  const searching = q !== "";
  const ql = q.toLowerCase();
  const shown = searching
    ? prefs.filter((x) => [x.title, x.desc ?? "", x.section].some((v) => v.toLowerCase().includes(ql)))
    : prefs.filter((x) => x.section === section);
  const groups = new Map<Section, Pref[]>();
  for (const x of shown) groups.set(x.section, [...(groups.get(x.section) ?? []), x]);
  const current = SECTIONS.find((x) => x.label === section)!;
  const close = () => {
    state.modal = null;
  };

  return (
    <ModalBox
      title="Preferences"
      onClose={close}
      width={820}
      height={540}
      actions={
        <>
          <div className="grow">
            <T text="Changes are saved as you make them." color="var(--muted)" size={12} />
          </div>
          <Btn label="Done" onClick={close} primary />
        </>
      }
    >
      <div style={{ display: "flex", flex: "1 1 0", minHeight: 0, alignSelf: "stretch", gap: 18 }}>
        <div className="col shrink0" style={{ width: 180, gap: 4 }}>
          <Field value={query} onChange={setQuery} placeholder="Search settings" style={{ flexShrink: 0 }} />
          <div style={{ height: 6 }} />
          {SECTIONS.map((sec) => (
            <NavItem
              key={sec.label}
              label={sec.label}
              selected={!searching && sec.label === section}
              onClick={() => {
                setQuery("");
                setSection(sec.label);
              }}
            />
          ))}
        </div>
        <div className="shrink0" style={{ width: 1, background: "var(--border)" }} />
        <div className="grow" style={{ overflowY: "auto" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {!searching ? (
              <div className="col" style={{ gap: 2, alignItems: "flex-start" }}>
                <T text={current.label} size={18} weight={700} />
                <T text={current.blurb} color="var(--muted)" size={12} />
              </div>
            ) : (
              <T
                text={shown.length === 0 ? `No settings match “${q}”.` : `${shown.length} setting${shown.length === 1 ? "" : "s"} matching “${q}”`}
                color="var(--muted)"
                size={13}
              />
            )}
            {[...groups].map(([key, items]) => (
              <div key={key} style={{ display: "contents" }}>
                {searching && <SectionLabel text={key.toUpperCase()} />}
                <div
                  className="shrink0"
                  style={{
                    borderRadius: 10,
                    overflow: "hidden",
                    background: alpha("var(--field)", 0.5),
                    boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--border) 50%, var(--field))",
                  }}
                >
                  {items.map((item, i) => (
                    <div key={`${item.title}-${i}`}>
                      {i > 0 && <div style={{ height: 1, background: "var(--border)" }} />}
                      <div className="row" style={{ padding: "12px 14px", gap: 16 }}>
                        <div className="col grow" style={{ gap: 2 }}>
                          <T text={item.title} weight={600} />
                          {item.desc?.trim() && <T text={item.desc} color="var(--muted)" size={12} mono={item.mono} />}
                        </div>
                        {item.control}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalBox>
  );
}
