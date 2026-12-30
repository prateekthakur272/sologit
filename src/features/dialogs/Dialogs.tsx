import { useEffect, useRef, useState } from "react";
import { AppMenus } from "@/features/menu/menus";
import type { LargeFileEntryDto } from "@/ipc/git";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { Field } from "@/shared/components/field";
import { ModalBox } from "@/shared/components/layout";
import { SectionLabel, T } from "@/shared/components/text";
import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { Platform } from "@/shared/lib/platform";
import { UpdateChecker } from "@/shared/lib/update";
import { Ic, Ico } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";
import type { Modal } from "@/state/modal";
import type { RepoController } from "@/state/repoController";

const spacer = (h: number) => <div className="shrink0" style={{ height: h }} />;

export function PromptDialog({ state, m }: { state: AppState; m: Extract<Modal, { kind: "prompt" }> }) {
  const [value, setValue] = useState(m.initial);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const submit = () => {
    const v = value.trim();
    if (!v) return;
    state.modal = null;
    m.onOk(v);
  };
  return (
    <ModalBox
      title={m.title}
      onClose={() => (state.modal = null)}
      width={440}
      actions={
        <>
          <Btn label="Cancel" onClick={() => (state.modal = null)} />
          <Btn label={m.confirm} onClick={submit} primary enabled={value.trim() !== ""} />
        </>
      }
    >
      <SectionLabel text={m.label} />
      <Field value={value} onChange={setValue} inputRef={input} onEnter={submit} />
    </ModalBox>
  );
}

export function ConfirmDialog({ state, m }: { state: AppState; m: Extract<Modal, { kind: "confirm" }> }) {
  return (
    <ModalBox
      title={m.title}
      onClose={() => (state.modal = null)}
      width={420}
      actions={
        <>
          <Btn label="Cancel" onClick={() => (state.modal = null)} />
          <Btn
            label={m.confirm}
            primary
            onClick={() => {
              state.modal = null;
              m.onOk();
            }}
          />
        </>
      }
    >
      <T text={m.message} />
    </ModalBox>
  );
}

export function AboutDialog({ state }: { state: AppState }) {
  return (
    <ModalBox title={`About ${AppConfig.NAME}`} onClose={() => (state.modal = null)} width={440} actions={<Btn label="Close" onClick={() => (state.modal = null)} primary />}>
      <div className="col" style={{ alignSelf: "stretch", alignItems: "center", gap: 6, padding: "8px 0" }}>
        <Ico icon={Ic.logo} tint="var(--accent)" size={56} />
        <T text={AppConfig.NAME} size={22} weight={700} />
        <T text={`Version ${AppMetadata.version}`} color="var(--muted)" size={12} />
        <T text={`by ${AppConfig.VENDOR}`} color="var(--muted)" size={12} />
        {spacer(6)}
        <div style={{ padding: "0 12px" }}>
          <T text={AppConfig.TAGLINE} color="var(--muted)" size={12} align="center" />
        </div>
        {spacer(6)}
        <T text={`Data stored locally in ${AppMetadata.host.dataDir}`} color="var(--muted)" size={11} mono align="center" />
      </div>
    </ModalBox>
  );
}

export function UpdateAvailableDialog({ state, version }: { state: AppState; version: string }) {
  const dismiss = () => {
    state.modal = null;
    UpdateChecker.dismissVersion(version);
  };
  return (
    <ModalBox
      title="Update Available"
      onClose={dismiss}
      width={420}
      actions={
        <>
          <Btn label="Later" onClick={dismiss} />
          <Btn
            label={`Download ${version}`}
            primary
            onClick={() => {
              state.modal = null;
              state.availableUpdate = null;
              void Platform.openUrl(AppConfig.RELEASES_URL);
            }}
          />
        </>
      }
    >
      <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
        <Ico icon={Ic.logo} tint="var(--accent)" size={32} />
        <div className="col grow" style={{ gap: 6 }}>
          <T text={`Version ${version} is now available`} weight={600} />
          <T text={`You are running ${AppMetadata.version}. Visit the GitHub releases page to download the latest build.`} color="var(--muted)" size={12} />
        </div>
      </div>
    </ModalBox>
  );
}

export function InstallGitDialog({ state, onRecheckGit }: { state: AppState; onRecheckGit?: () => Promise<boolean> }) {
  const [cmd, url, osName] = Platform.isMac
    ? ["xcode-select --install", "https://git-scm.com/download/mac", "macOS"]
    : Platform.isWindows
      ? ["winget install --id Git.Git -e --source winget", "https://git-scm.com/download/win", "Windows"]
      : ["sudo apt install git", "https://git-scm.com/download/linux", "Linux"];
  return (
    <ModalBox
      title="Git Not Found"
      onClose={() => (state.modal = null)}
      width={480}
      actions={
        <>
          <Btn label="Later" onClick={() => (state.modal = null)} />
          <Btn label="Download Git" icon={Ic.open} onClick={() => void Platform.openUrl(url)} />
          {onRecheckGit && (
            <Btn
              label="Check Again"
              primary
              onClick={async () => {
                if (await onRecheckGit()) {
                  state.modal = null;
                  state.showToast("Git detected");
                } else state.showToast("Git is still not found on PATH");
              }}
            />
          )}
        </>
      }
    >
      <T text={`SoloGit uses the system git CLI for commits, staging, branches, and remotes. Install Git for ${osName} using the command below or the download page.`} color="var(--muted)" size={12.5} />
      {spacer(4)}
      <div className="row" style={{ alignSelf: "stretch", gap: 8, padding: "6px 6px 6px 10px", borderRadius: 6, background: "var(--field)", border: "1px solid var(--border)" }}>
        <div className="grow">
          <T text={cmd} mono size={12} />
        </div>
        <IconBtn
          icon={Ic.copy}
          size={14}
          onClick={() => {
            void Platform.copy(cmd);
            state.showToast("Copied install command");
          }}
        />
      </div>
    </ModalBox>
  );
}

function formatBytes(n: number) {
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}

export function LargeFilesDialog({ state, repo }: { state: AppState; repo: RepoController | null }) {
  const [entries, setEntries] = useState<LargeFileEntryDto[] | null>(null);
  useEffect(() => {
    let live = true;
    void (repo ? repo.findLargeFiles(25) : Promise.resolve([])).then((l) => live && setEntries(l));
    return () => {
      live = false;
    };
  }, [repo]);
  const note = (text: string) => (
    <div style={{ alignSelf: "stretch", padding: 20 }}>
      <T text={text} color="var(--muted)" align="center" />
    </div>
  );
  return (
    <ModalBox title="Largest Files in History" onClose={() => (state.modal = null)} width={560} actions={<Btn label="Close" onClick={() => (state.modal = null)} />}>
      {entries === null ? (
        note("Scanning repository history…")
      ) : !entries.length ? (
        note("No blobs found in history.")
      ) : (
        <div style={{ alignSelf: "stretch", maxHeight: 340, overflowY: "auto" }}>
          {entries.map((e) => (
            <div key={e.oid + e.path} className="row" style={{ gap: 8, padding: "6px 8px", borderBottom: `1px solid ${alpha("var(--border)", 0.4)}` }}>
              <span className="shrink0" style={{ width: 68, fontFamily: "var(--mono)", fontSize: ts(11.5), fontWeight: 600, color: e.sizeBytes >= 1024 * 1024 ? "var(--err)" : "var(--warn)" }}>
                {formatBytes(e.sizeBytes)}
              </span>
              <span className="grow" style={{ fontFamily: "var(--mono)", fontSize: ts(11.5), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {e.path}
              </span>
              {repo && (
                <Btn
                  label="Purge…"
                  onClick={() => {
                    state.modal = null;
                    AppMenus.purgePathFromHistory(state, repo, { initialPath: e.path });
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </ModalBox>
  );
}
