import { useEffect, useState } from "react";
import { IconBtn } from "@/shared/components/buttons";
import { SectionLabel, T } from "@/shared/components/text";
import { AppMetadata } from "@/shared/lib/config";
import { cx } from "@/shared/lib/css";
import { Ic, Ico } from "@/shared/theme/icons";
import { useUiStore } from "@/state/uiStore";
import { NavItem } from "./NavItem";
import { useAppearancePrefs } from "./prefs/appearancePrefs";
import { useGeneralPrefs } from "./prefs/generalPrefs";
import { shortcutPrefs } from "./prefs/shortcutPrefs";
import { useDataPrefs } from "./prefs/useDataPrefs";
import { useProfilePrefs } from "./prefs/useProfilePrefs";
import { GitHubPanel } from "./GitHubPanel";
import { useGitHubPrefs } from "./prefs/useGitHubPrefs";
import { ProfilesPanel } from "./ProfilesPanel";
import { type Pref, type Section, SECTIONS } from "./sections";
import { SettingsCard } from "./SettingsCard";
import styles from "./PreferencesDialog.module.css";

/** Two-pane desktop Preferences window with icon sidebar, live search, and hairline form rows. */
export function PreferencesDialog() {
  const initialSection = useUiStore.getState().prefsSection;
  const clearPrefsSection = useUiStore((s) => s.clearPrefsSection);
  const closeModal = useUiStore((s) => s.closeModal);
  const [section, setSection] = useState<Section>(() => SECTIONS.find((s) => s.label === initialSection)?.label ?? "General");
  const [query, setQuery] = useState("");

  useEffect(() => {
    clearPrefsSection();
  }, [clearPrefsSection]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [closeModal]);

  const openProfiles = () => {
    setQuery("");
    setSection("Profiles");
  };
  const openGitHub = () => {
    setQuery("");
    setSection("GitHub");
  };
  const prefs: Pref[] = [
    ...useGeneralPrefs(),
    ...useAppearancePrefs(),
    ...useProfilePrefs(openProfiles),
    ...useGitHubPrefs(openGitHub),
    ...shortcutPrefs,
    ...useDataPrefs(),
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

  return (
    <div className={cx("row", styles.scrim)} onMouseDown={(e) => e.target === e.currentTarget && closeModal()}>
      <div role="dialog" aria-label="Preferences" className={styles.dialog}>
        <aside className={cx("col shrink0", styles.sidebar)}>
          <div className={styles.sidebarTitle}>
            <SectionLabel text="PREFERENCES" />
          </div>
          <label className={cx("row", styles.search)}>
            <Ico icon={Ic.search} size={14} tint="var(--on-surface-variant)" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search settings"
              className={styles.searchInput}
              autoFocus
            />
            {query && (
              <button type="button" className={styles.clearBtn} onClick={() => setQuery("")} aria-label="Clear search">
                <Ico icon={Ic.close} size={13} tint="var(--on-surface-variant)" />
              </button>
            )}
          </label>
          <nav className={cx("col grow", styles.nav)}>
            {SECTIONS.map((sec) => (
              <NavItem
                key={sec.label}
                label={sec.label}
                icon={sec.icon}
                selected={!searching && sec.label === section}
                onClick={() => {
                  setQuery("");
                  setSection(sec.label);
                }}
              />
            ))}
          </nav>
          <div className={cx("col", styles.sidebarFooter)}>
            <span className={styles.footerNote}>Changes save automatically</span>
            <span className={styles.version}>v{AppMetadata.version}</span>
          </div>
        </aside>

        <main className={cx("col grow", styles.main)}>
          <header className={cx("row shrink0", styles.header)}>
            <div className={cx("col grow", styles.heading)}>
              <T text={searching ? "Search results" : current.label} size={22} weight={700} />
              <T
                text={
                  searching
                    ? shown.length === 0
                      ? `No settings match “${q}”.`
                      : `${shown.length} setting${shown.length === 1 ? "" : "s"} matching “${q}”`
                    : current.blurb
                }
                color="var(--on-surface-variant)"
                size={12.5}
              />
            </div>
            <IconBtn icon={Ic.close} size={16} title="Close Preferences" onClick={closeModal} />
          </header>

          <div className={cx("grow overlay-scroll", styles.body)}>
            {!searching && section === "Profiles" ? (
              <ProfilesPanel />
            ) : !searching && section === "GitHub" ? (
              <GitHubPanel />
            ) : (
              [...groups].map(([key, items]) => (
                <section key={key} className={styles.group}>
                  {searching && (
                    <div className={styles.groupTitle}>
                      <SectionLabel text={key.toUpperCase()} />
                    </div>
                  )}
                  <SettingsCard items={items} />
                </section>
              ))
            )}
          </div>
        </main>
        <div className={styles.outline} />
      </div>
    </div>
  );
}
