import { Btn } from "@/shared/components/buttons";
import { ModalBox } from "@/shared/components/layout";
import { T } from "@/shared/components/text";
import { AppConfig } from "@/shared/lib/config";
import { IssueReport, Platform } from "@/shared/lib/platform";
import { Ic, Ico } from "@/shared/theme/icons";
import { useAppState } from "@/state/context";
import { ActionTile } from "./ActionTile";
import { Hero } from "./Hero";
import { LinkCard } from "./LinkCard";
import { cx } from "@/shared/lib/css";
import styles from "./DeveloperDialog.module.css";

/** Developer and GitHub dialog: author identity, quick actions, and the project's GitHub links. */
export function DeveloperDialog() {
  const state = useAppState();
  const close = () => state.closeModal();
  return (
    <ModalBox title="Developer" onClose={close} width={620} actions={<Btn label="Close" onClick={close} primary />}>
      <div className={styles.body}>
        <Hero />
        <div className={cx("row shrink0", styles.tiles)}>
          <ActionTile
            icon={Ic.code}
            color="var(--accent)"
            title="Source Code"
            subtitle="Browse repository & code"
            onClick={() => void Platform.openUrl(AppConfig.HOMEPAGE)}
          />
          <ActionTile
            icon={Ic.star}
            color="#e3b341"
            title="Star on GitHub"
            subtitle="Bookmark & show support"
            onClick={() => void Platform.openUrl(AppConfig.HOMEPAGE)}
          />
        </div>
        <div className={cx("row shrink0", styles.tiles)}>
          <ActionTile
            icon={Ic.download}
            color="var(--ok)"
            title="Releases & Notes"
            subtitle="Latest binaries & changelog"
            onClick={() => void Platform.openUrl(AppConfig.RELEASES_URL)}
          />
          <ActionTile
            icon={Ic.bug}
            color="var(--warn)"
            title="Report an Issue"
            subtitle="Bugs, ideas & suggestions"
            onClick={() => void Platform.openUrl(IssueReport.url())}
          />
        </div>
        {AppConfig.MORE_APPS_URL.trim() && <LinkCard label="Explore more apps" icon={Ic.apps} url={AppConfig.MORE_APPS_URL} />}
        <div className={cx("row shrink0", styles.note)}>
          <Ico icon={Ic.favorite} tint="#f778ba" size={14} />
          <div className="grow">
            <T
              text={`${AppConfig.NAME} is built in the open. Bug reports, ideas and pull requests are welcome on GitHub.`}
              color="var(--muted)"
              size={11.5}
            />
          </div>
        </div>
      </div>
    </ModalBox>
  );
}
