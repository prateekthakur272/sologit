import { useEffect, useRef, useState } from "react";
import { Tooltip } from "@/shared/components/Tooltip";
import { Btn, IconBtn } from "@/shared/components/buttons";
import { ModalBox } from "@/shared/components/layout";
import { useHover } from "@/shared/components/modifiers";
import { T } from "@/shared/components/text";
import { AppConfig, AppMetadata } from "@/shared/lib/config";
import { IssueReport, Platform } from "@/shared/lib/platform";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { alpha, ts } from "@/shared/theme/theme";
import type { AppState } from "@/state/appState";

const GOLD = "#e3b341";

const PINK = "#f778ba";

const SKY = "#54c5f8";

/** Developer and GitHub dialog: author identity, quick actions, and the project's GitHub links. */
export function DeveloperDialog({ state }: { state: AppState }) {
  const close = () => {
    state.modal = null;
  };
  return (
    <ModalBox title="Developer" onClose={close} width={620} actions={<Btn label="Close" onClick={close} primary />}>
      <div style={{ display: "flex", flexDirection: "column", alignSelf: "stretch", gap: 14, minHeight: 0, overflowY: "auto" }}>
        <Hero />
        <div className="row shrink0" style={{ gap: 6 }}>
          <ActionTile icon={Ic.code} color="var(--accent)" title="Source Code" subtitle="Browse repository & code" onClick={() => void Platform.openUrl(AppConfig.HOMEPAGE)} />
          <ActionTile icon={Ic.star} color={GOLD} title="Star on GitHub" subtitle="Bookmark & show support" onClick={() => void Platform.openUrl(AppConfig.HOMEPAGE)} />
        </div>
        <div className="row shrink0" style={{ gap: 6 }}>
          <ActionTile icon={Ic.download} color="var(--ok)" title="Releases & Notes" subtitle="Latest binaries & changelog" onClick={() => void Platform.openUrl(AppConfig.RELEASES_URL)} />
          <ActionTile icon={Ic.bug} color="var(--warn)" title="Report an Issue" subtitle="Bugs, ideas & suggestions" onClick={() => void Platform.openUrl(IssueReport.url())} />
        </div>
        {AppConfig.MORE_APPS_URL.trim() && <LinkCard label="Explore more apps" icon={Ic.apps} url={AppConfig.MORE_APPS_URL} />}
        <div className="row shrink0" style={{ gap: 8, padding: "10px 12px", borderRadius: 6, background: "var(--panel)", boxShadow: "inset 0 0 0 1px var(--border)" }}>
          <Ico icon={Ic.favorite} tint={PINK} size={14} />
          <div className="grow">
            <T text={`${AppConfig.NAME} is built in the open. Bug reports, ideas and pull requests are welcome on GitHub.`} color="var(--muted)" size={11.5} />
          </div>
        </div>
      </div>
    </ModalBox>
  );
}

function Hero() {
  const [hov, bind] = useHover();
  return (
    <div className="row shrink0" style={{ gap: 14, padding: 14, borderRadius: 8, background: "var(--field)", boxShadow: "inset 0 0 0 1px var(--border)" }}>
      <div className="shrink0" style={{ position: "relative" }}>
        <div className="row" style={{ width: 58, height: 58, justifyContent: "center", borderRadius: "50%", background: "var(--panel)", border: "1.5px solid var(--border)" }}>
          <Ico icon={Ic.gitHub} tint="var(--text)" size={34} />
        </div>
        <div style={{ position: "absolute", right: 0, bottom: 0, width: 14, height: 14, borderRadius: "50%", background: "var(--ok)", border: "2px solid var(--panel)" }} />
      </div>
      <div className="col grow" style={{ gap: 4, alignItems: "flex-start" }}>
        <div className="row" style={{ gap: 8 }}>
          <T text={AppConfig.VENDOR} size={18} weight={700} />
          <div
            {...bind}
            className="row"
            onClick={() => void Platform.openUrl(AppConfig.DEVELOPER_URL)}
            style={{
              gap: 4,
              padding: "4px 9px",
              borderRadius: 4,
              cursor: "pointer",
              background: alpha("var(--accent)", hov ? 0.2 : 0.12),
              boxShadow: `inset 0 0 0 1px ${hov ? "var(--accent)" : alpha("var(--accent)", 0.3)}`,
            }}
          >
            <Ico icon={Ic.gitHub} tint="var(--accent)" size={11} />
            <Tiny text="@prateekthakur272" size={10.5} color="var(--accent)" />
          </div>
        </div>
        <T text={`Developer of ${AppConfig.NAME}`} size={12} color="var(--muted)" />
        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 6px" }}>
          <Badge label="Public Repo" color="var(--ok)" dot />
          <Badge label={`v${AppMetadata.version}`} color="var(--accent)" />
          <Badge label="Tauri Desktop" color={SKY} />
          <Badge label="Open Source" color="var(--muted)" />
        </div>
      </div>
    </div>
  );
}

const Badge = ({ label, color, dot }: { label: string; color: string; dot?: boolean }) => (
  <div className="row" style={{ gap: 4, padding: "4px 8px", borderRadius: 12, background: alpha(color, 0.12), boxShadow: `inset 0 0 0 1px ${alpha(color, 0.3)}` }}>
    {dot && <div style={{ width: 5, height: 5, borderRadius: "50%", background: color }} />}
    <Tiny text={label} size={10} color={color} />
  </div>
);

function ActionTile({ icon, color, title, subtitle, onClick }: { icon: IconData; color: string; title: string; subtitle: string; onClick: () => void }) {
  const [hov, bind] = useHover();
  return (
    <div
      {...bind}
      role="button"
      className="row grow"
      onClick={onClick}
      style={{
        gap: 10,
        padding: "10px 12px",
        borderRadius: 8,
        cursor: "pointer",
        background: hov ? "var(--hover)" : "var(--field)",
        boxShadow: `inset 0 0 0 1px ${hov ? alpha(color, 0.6) : "var(--border)"}`,
        transition: "background-color 140ms linear, box-shadow 140ms linear",
      }}
    >
      <div className="row shrink0" style={{ width: 32, height: 32, justifyContent: "center", borderRadius: 6, background: alpha(color, hov ? 0.2 : 0.12) }}>
        <Ico icon={icon} tint={color} size={16} />
      </div>
      <div className="col grow" style={{ gap: 2, alignItems: "flex-start" }}>
        <div className="row" style={{ gap: 4 }}>
          <Tiny text={title} size={12.5} color="var(--text)" />
          <Ico icon={Ic.arrowOut} tint={hov ? color : "var(--muted)"} size={11} />
        </div>
        <Tiny text={subtitle} size={10.5} color="var(--muted)" weight={400} />
      </div>
    </div>
  );
}

function LinkCard({ label, icon, url }: { label: string; icon: IconData; url: string }) {
  const [copied, setCopied] = useState(false);
  const [hov, bind] = useHover();
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);

  const copy = () => {
    void Platform.copy(url);
    setCopied(true);
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      {...bind}
      className="col shrink0"
      style={{ gap: 4, padding: 10, borderRadius: 8, alignItems: "stretch", background: "var(--field)", boxShadow: `inset 0 0 0 1px ${hov ? alpha("var(--accent)", 0.4) : "var(--border)"}` }}
    >
      <div className="row" style={{ gap: 5 }}>
        <Ico icon={icon} tint="var(--muted)" size={12} />
        <T text={label.toUpperCase()} color="var(--muted)" size={10.5} weight={600} />
      </div>
      <div className="row" style={{ gap: 6, padding: "4px 4px 4px 10px", borderRadius: 6, background: "var(--panel)", boxShadow: "inset 0 0 0 1px var(--border)" }}>
        <div className="grow">
          <T text={url} mono size={10.5} />
        </div>
        <Tooltip message={copied ? "Copied" : "Copy link"}>
          <IconBtn icon={copied ? Ic.check : Ic.copy} color={copied ? "var(--ok)" : "var(--muted)"} size={15} onClick={copy} />
        </Tooltip>
        <Tooltip message="Open in browser">
          <IconBtn icon={Ic.open} color="var(--accent)" size={15} onClick={() => void Platform.openUrl(url)} />
        </Tooltip>
      </div>
    </div>
  );
}

const Tiny = ({ text, size, color, weight = 600 }: { text: string; size: number; color: string; weight?: number }) => (
  <span style={{ color, fontSize: ts(size), lineHeight: 1.2, letterSpacing: 0.3, fontWeight: weight }}>{text}</span>
);
