import { AppMenus } from "@/features/menu/menus";
import { Btn } from "@/shared/components/buttons";
import { T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import type { AppState } from "@/state/appState";
import type { RepoController } from "@/state/repoController";

export function Welcome({ state, repo }: { state: AppState; repo: RepoController }) {
  return (
    <div className="col fill" style={{ padding: 40, overflow: "auto" }}>
      <div className="col" style={{ margin: "auto", alignItems: "center", flex: "none" }}>
        <Ico icon={Ic.logo} tint="var(--accent)" size={52} />
        <div style={{ marginTop: 8 }}>
          <T text={AppConfig.NAME} size={26} weight={700} />
        </div>
        <div style={{ marginTop: 4, marginBottom: 22 }}>
          <T text="An independent, local-first desktop Git client." color="var(--muted)" />
        </div>
        <div className="row" style={{ gap: 10 }}>
          <Btn label="Open Repository" primary icon={Ic.folderOpen} onClick={() => void AppMenus.openRepo(state)} />
          <Btn
            label="Init Repo"
            icon={Ic.newFolder}
            onClick={async () => {
              const dir = await Platform.pickDirectory("Initialize New Git Repository");
              if (dir !== null && (await repo.initRepository(dir))) state.addRepository(dir);
            }}
          />
          <Btn
            label="Clone Repo"
            icon={Ic.download}
            onClick={() => {
              state.modal = {
                kind: "prompt", title: "Clone Repository", initial: "", label: "Repository URL (HTTPS or SSH)", confirm: "Choose Destination…",
                onOk: async (url) => {
                  const dir = await Platform.pickDirectory("Select Clone Destination Folder");
                  if (dir !== null && (await repo.cloneRepository(url, dir))) {
                    state.addRepository(dir);
                    state.showToast("Cloned repository");
                  }
                },
              };
            }}
          />
          <Btn label="Preferences" icon={Ic.settings} onClick={() => (state.modal = { kind: "settings" })} />
        </div>
      </div>
    </div>
  );
}
