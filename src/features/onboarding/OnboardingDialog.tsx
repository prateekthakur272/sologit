import { type CSSProperties, type ReactNode, useState } from "react";
import { AppMenus } from "@/features/menu/menus";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { ModalBox } from "@/shared/components/layout";
import { Clickable } from "@/shared/components/modifiers";
import { SectionLabel, T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { THEME_MODES } from "@/shared/lib/model";
import { Platform } from "@/shared/lib/platform";
import { AppStore } from "@/shared/lib/storage";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { alpha } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

const TOTAL_STEPS = 4;

const column = (gap: number): CSSProperties => ({ display: "flex", flexDirection: "column", alignItems: "flex-start", gap, alignSelf: "stretch", minWidth: 0 });

const card = (border: string): CSSProperties => ({ padding: 12, borderRadius: 8, background: "var(--field)", border: `1px solid ${border}` });

/** Multi-step first-run onboarding wizard. */
export function OnboardingDialog({ state, repo }: { state: AppState; repo?: RepoController | null }) {
  const [step, setStep] = useState(0);
  const [checkingGit, setCheckingGit] = useState(false);
  // Optional first Git profile fields (Step 3).
  const [label, setLabel] = useState("Personal");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sshKeyPath, setSshKeyPath] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);

  const finish = () => {
    AppStore.setFlag("onboardingDone", "true");
    state.modal = null;
  };

  const canSave = !!(label.trim() && name.trim() && email.trim());

  const saveProfile = () => {
    if (!canSave) return;
    state.addProfile({
      id: `profile_${Date.now() * 1000}`,
      label: label.trim(),
      name: name.trim(),
      email: email.trim(),
      sshKeyPath: sshKeyPath.trim(),
    });
    setProfileSaved(true);
    state.showToast(`Saved profile "${label.trim()}"`);
  };

  const recheckGit = async () => {
    if (!repo) return;
    setCheckingGit(true);
    await repo.init();
    setCheckingGit(false);
    state.showToast(repo.missingGit ? "Git is still not found on PATH" : "Git detected");
  };

  const edit = (set: (v: string) => void) => (v: string) => {
    set(v);
    setProfileSaved(false);
  };

  const welcome = () => {
    const missingGit = repo?.missingGit ?? false;
    const gitVer = repo?.gitVersion;
    const [cmd, url, osName] = Platform.isMac
      ? ["xcode-select --install", "https://git-scm.com/download/mac", "macOS"]
      : Platform.isWindows
        ? ["winget install --id Git.Git -e --source winget", "https://git-scm.com/download/win", "Windows"]
        : ["sudo apt install git", "https://git-scm.com/download/linux", "Linux"];
    return (
      <div style={column(12)}>
        <div className="row" style={{ gap: 12, alignSelf: "stretch" }}>
          <div
            className="row shrink0"
            style={{ width: 48, height: 48, justifyContent: "center", borderRadius: 12, background: alpha("var(--accent)", 0.14), border: `1px solid ${alpha("var(--accent)", 0.3)}` }}
          >
            <Ico icon={Ic.logo} size={28} tint="var(--accent)" />
          </div>
          <div className="col grow" style={{ gap: 2 }}>
            <T text="Local-first Git without the clutter" size={16} weight={700} />
            <T text="Powered by Rust (gitoxide) for fast local reads and your system Git CLI for safe mutations." size={12} color="var(--muted)" />
          </div>
        </div>
        <div style={{ ...column(8), ...card(missingGit ? alpha("var(--warn)", 0.5) : alpha("var(--ok)", 0.35)) }}>
          <div className="row" style={{ gap: 8, alignSelf: "stretch" }}>
            <Ico icon={missingGit ? Ic.warning : Ic.checkCircle} size={16} tint={missingGit ? "var(--warn)" : "var(--ok)"} />
            <div className="grow">
              <T
                text={missingGit ? "Git CLI not found on PATH" : gitVer ? `Git detected (${gitVer})` : "Ready to inspect local repositories"}
                size={12.5}
                weight={600}
              />
            </div>
            {repo && <Btn label={checkingGit ? "Checking…" : "Check Again"} enabled={!checkingGit} onClick={() => void recheckGit()} />}
          </div>
          {missingGit ? (
            <>
              <T text={`Install Git for ${osName} to enable staging, commits, branches, and remotes:`} size={11.5} color="var(--muted)" />
              <div className="row" style={{ gap: 6, alignSelf: "stretch" }}>
                <div className="grow" style={{ padding: "5px 8px", borderRadius: 5, background: "var(--panel)", border: "1px solid var(--border)" }}>
                  <T text={cmd} mono size={11.5} />
                </div>
                <IconBtn
                  icon={Ic.copy}
                  size={14}
                  onClick={() => {
                    void Platform.copy(cmd);
                    state.showToast("Copied install command");
                  }}
                />
                <Btn label="Download" onClick={() => void Platform.openUrl(url)} />
              </div>
            </>
          ) : (
            <T text="Your hooks, GPG/SSH signing, credential helpers, and includeIf rules continue working natively." size={11.5} color="var(--muted)" />
          )}
        </div>
        <FeatureBullet icon={Ic.branch} text="Parallel commit-graph lanes, merge curves, and worktree tabs" />
        <FeatureBullet icon={Ic.compare} text="Virtualized Unified & Side-by-Side diffs with List / Tree changes view" />
        <FeatureBullet icon={Ic.history} text="Built-in 3-way conflict resolver and safe Reflog time travel" />
      </div>
    );
  };

  const appearance = () => {
    const cur = state.settings;
    return (
      <div style={column(14)}>
        <div style={column(2)}>
          <T text="Appearance & Layout" size={15} weight={700} />
          <T text="Pick your defaults. Changes apply live and can be adjusted anytime in Preferences." size={12} color="var(--muted)" />
        </div>
        <ChoiceGroup label="THEME">
          {THEME_MODES.map((m) => (
            <ChoiceChip key={m.id} label={m.label} selected={cur.theme === m.id} onTap={() => state.updateSettings({ theme: m.id })} />
          ))}
        </ChoiceGroup>
        <ChoiceGroup label="CHANGES VIEW">
          <ChoiceChip label="List (Flat paths)" selected={!cur.changesTreeMode} onTap={() => state.updateSettings({ changesTreeMode: false })} />
          <ChoiceChip label="Tree (Compacted dirs)" selected={cur.changesTreeMode} onTap={() => state.updateSettings({ changesTreeMode: true })} />
        </ChoiceGroup>
        <ChoiceGroup label="DIFF LAYOUT">
          <ChoiceChip label="Unified" selected={!cur.diffSideBySide} onTap={() => state.updateSettings({ diffSideBySide: false })} />
          <ChoiceChip label="Side by Side" selected={cur.diffSideBySide} onTap={() => state.updateSettings({ diffSideBySide: true })} />
        </ChoiceGroup>
      </div>
    );
  };

  const profile = () => (
    <div style={column(10)}>
      <div style={column(2)}>
        <T text="Add a Git Profile (Optional)" size={15} weight={700} />
        <T
          text="Manage multiple identities (Personal, Work, OSS). SoloGit writes only to each repo's local .git/config and never modifies global ~/.gitconfig."
          size={12}
          color="var(--muted)"
        />
      </div>
      <div className="row" style={{ gap: 8, alignSelf: "stretch" }}>
        <LabeledField label="LABEL" style={{ flex: "1 1 0" }}>
          <Field value={label} onChange={edit(setLabel)} placeholder="Personal" />
        </LabeledField>
        <LabeledField label="USER NAME" style={{ flex: "2 1 0" }}>
          <Field value={name} onChange={edit(setName)} placeholder="Your Name" />
        </LabeledField>
      </div>
      <LabeledField label="EMAIL">
        <Field value={email} onChange={edit(setEmail)} placeholder="you@example.com" />
      </LabeledField>
      <LabeledField label="SSH KEY PATH (OPTIONAL)">
        <Field value={sshKeyPath} onChange={edit(setSshKeyPath)} placeholder="~/.ssh/id_ed25519" mono />
      </LabeledField>
      <div className="row" style={{ gap: 8, alignSelf: "stretch" }}>
        <Btn label={profileSaved ? "Saved" : "Save Profile"} icon={profileSaved ? Ic.check : Ic.add} enabled={canSave && !profileSaved} onClick={saveProfile} />
        {profileSaved && <T text="You can add more profiles anytime in Preferences → Profiles." size={11.5} color="var(--ok)" />}
      </div>
    </div>
  );

  const done = () => (
    <div style={column(12)}>
      <div style={column(2)}>
        <T text="You're all set" size={15} weight={700} />
        <T text="Open an existing repository, initialize a new one, or clone from a remote URL." size={12} color="var(--muted)" />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <Btn
          label="Open Repository…"
          icon={Ic.folderOpen}
          primary
          onClick={() => {
            finish();
            void AppMenus.openRepo(state);
          }}
        />
        {repo && (
          <>
            <Btn
              label="Init Repo"
              icon={Ic.newFolder}
              onClick={() => {
                finish();
                void AppMenus.initRepo(state, repo);
              }}
            />
            <Btn
              label="Clone Repo"
              icon={Ic.download}
              onClick={() => {
                finish();
                AppMenus.cloneRepo(state, repo);
              }}
            />
          </>
        )}
      </div>
      <div style={{ ...column(6), ...card("var(--border)") }}>
        <SectionLabel text="KEY SHORTCUTS" />
        <ShortcutRow keys={Platform.isMac ? "⌘K" : "Ctrl+K"} desc="Command Palette (repos, branches, Git actions, profiles)" />
        <ShortcutRow keys={Platform.isMac ? "⌘O" : "Ctrl+O"} desc="Open Repository" />
        <ShortcutRow keys={Platform.isMac ? "⌘1–4" : "Ctrl+1–4"} desc="Switch Changes / Graph / Conflicts / Reflog" />
        <ShortcutRow keys={Platform.isMac ? "⌘B" : "Ctrl+B"} desc="Toggle Sidebar" />
      </div>
    </div>
  );

  return (
    <ModalBox
      title={`Welcome to ${AppConfig.NAME}`}
      onClose={finish}
      width={560}
      actions={
        <>
          <Btn label="Skip" onClick={finish} />
          <div className="grow" />
          {step > 0 && <Btn label="Back" onClick={() => setStep(step - 1)} />}
          {step < TOTAL_STEPS - 1 ? (
            <Btn
              label="Next"
              primary
              onClick={() => {
                if (step === 2 && !profileSaved && canSave) saveProfile();
                setStep(step + 1);
              }}
            />
          ) : (
            <Btn label="Get Started" primary onClick={finish} />
          )}
        </>
      }
    >
      <StepIndicator step={step} total={TOTAL_STEPS} />
      <div className="shrink0" style={{ height: 6 }} />
      {step === 0 ? welcome() : step === 1 ? appearance() : step === 2 ? profile() : done()}
    </ModalBox>
  );
}

function StepIndicator({ step, total }: { step: number; total: number }) {
  return (
    <div className="row shrink0" style={{ gap: 6, alignSelf: "stretch" }}>
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className="shrink0"
          style={{
            width: i === step ? 24 : 8,
            height: 6,
            borderRadius: 3,
            background: i === step ? "var(--accent)" : i < step ? alpha("var(--accent)", 0.45) : "var(--border)",
            transition: "width 180ms linear, background-color 180ms linear",
          }}
        />
      ))}
      <div className="grow" />
      <T text={`Step ${step + 1} of ${total}`} size={11} color="var(--muted)" mono softWrap={false} />
    </div>
  );
}

const FeatureBullet = ({ icon, text }: { icon: IconData; text: string }) => (
  <div className="row" style={{ gap: 8, alignSelf: "stretch" }}>
    <Ico icon={icon} size={14} tint="var(--accent)" />
    <div className="grow">
      <T text={text} size={12} />
    </div>
  </div>
);

const LabeledField = ({ label, children, style }: { label: string; children: ReactNode; style?: CSSProperties }) => (
  <div style={{ ...column(4), ...style }}>
    <SectionLabel text={label} />
    {children}
  </div>
);

const ChoiceGroup = ({ label, children }: { label: string; children: ReactNode }) => (
  <div style={column(6)}>
    <SectionLabel text={label} />
    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 8px" }}>{children}</div>
  </div>
);

const ChoiceChip = ({ label, selected, onTap }: { label: string; selected: boolean; onTap: () => void }) => (
  <Clickable onClick={onTap}>
    <div
      style={{
        padding: "7px 12px",
        borderRadius: 6,
        background: selected ? alpha("var(--accent)", 0.16) : "var(--field)",
        border: `1px solid ${selected ? "var(--accent)" : "var(--border)"}`,
      }}
    >
      <T text={label} size={12} weight={selected ? 600 : undefined} color={selected ? "var(--accent)" : "var(--text)"} softWrap={false} />
    </div>
  </Clickable>
);

const ShortcutRow = ({ keys, desc }: { keys: string; desc: string }) => (
  <div className="row" style={{ gap: 10, alignSelf: "stretch" }}>
    <div className="shrink0" style={{ width: 72 }}>
      <T text={keys} mono size={11.5} color="var(--accent)" />
    </div>
    <div className="grow">
      <T text={desc} size={12} color="var(--muted)" />
    </div>
  </div>
);
