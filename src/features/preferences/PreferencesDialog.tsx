import { useEffect, useState } from "react";
import { Btn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { ModalBox } from "@/shared/components/layout";
import { Divider, Spacer } from "@/shared/components/surfaces";
import { SectionLabel, T } from "@/shared/components/text";
import { useAppState } from "@/state/context";
import { NavItem } from "./NavItem";
import { appearancePrefs } from "./prefs/appearancePrefs";
import { generalPrefs } from "./prefs/generalPrefs";
import { shortcutPrefs } from "./prefs/shortcutPrefs";
import { useDataPrefs } from "./prefs/useDataPrefs";
import { useProfilePrefs } from "./prefs/useProfilePrefs";
import { type Pref, type Section, SECTIONS } from "./sections";
import { SettingsCard } from "./SettingsCard";
import { cx } from "@/shared/lib/css";
import styles from "./PreferencesDialog.module.css";

/** App-level preferences with left navigation rail and live search. */
export function PreferencesDialog() {
  const state = useAppState();
  const [section, setSection] = useState<Section>(() => SECTIONS.find((s) => s.label === state.prefsSection)?.label ?? "General");
  const [query, setQuery] = useState("");

  useEffect(() => {
    state.prefsSection = null;
  }, [state]);

  const prefs: Pref[] = [
    ...generalPrefs(state),
    ...appearancePrefs(state),
    ...useProfilePrefs(state),
    ...shortcutPrefs,
    ...useDataPrefs(state),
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
  const close = () => state.closeModal();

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
      <div className={styles.layout}>
        <div className={cx("col shrink0", styles.nav)}>
          <Field value={query} onChange={setQuery} placeholder="Search settings" className={styles.search} />
          <Spacer height={6} />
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
        <Divider vertical />
        <div className={cx("grow", styles.content)}>
          <div className={styles.sections}>
            {!searching ? (
              <div className={cx("col", styles.heading)}>
                <T text={current.label} size={18} weight={700} />
                <T text={current.blurb} color="var(--muted)" size={12} />
              </div>
            ) : (
              <T
                text={
                  shown.length === 0
                    ? `No settings match “${q}”.`
                    : `${shown.length} setting${shown.length === 1 ? "" : "s"} matching “${q}”`
                }
                color="var(--muted)"
                size={13}
              />
            )}
            {[...groups].map(([key, items]) => (
              <div key={key} className={styles.group}>
                {searching && <SectionLabel text={key.toUpperCase()} />}
                <SettingsCard items={items} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalBox>
  );
}
