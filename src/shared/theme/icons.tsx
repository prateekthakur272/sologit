import AccountTreeSvg from "@material-design-icons/svg/round/account_tree.svg?raw";
import CloseSvg from "@material-design-icons/svg/round/close.svg?raw";
import AddSvg from "@material-design-icons/svg/round/add.svg?raw";
import MoreVertSvg from "@material-design-icons/svg/round/more_vert.svg?raw";
import RefreshSvg from "@material-design-icons/svg/round/refresh.svg?raw";
import UnfoldLessSvg from "@material-design-icons/svg/round/unfold_less.svg?raw";
import UnfoldMoreSvg from "@material-design-icons/svg/round/unfold_more.svg?raw";
import KeyboardArrowUpSvg from "@material-design-icons/svg/round/keyboard_arrow_up.svg?raw";
import KeyboardArrowDownSvg from "@material-design-icons/svg/round/keyboard_arrow_down.svg?raw";
import ChevronRightSvg from "@material-design-icons/svg/round/chevron_right.svg?raw";
import ChevronLeftSvg from "@material-design-icons/svg/round/chevron_left.svg?raw";
import CheckSvg from "@material-design-icons/svg/round/check.svg?raw";
import CheckCircleSvg from "@material-design-icons/svg/round/check_circle.svg?raw";
import CancelSvg from "@material-design-icons/svg/round/cancel.svg?raw";
import FolderSvg from "@material-design-icons/svg/round/folder.svg?raw";
import FolderOpenSvg from "@material-design-icons/svg/round/folder_open.svg?raw";
import CreateNewFolderSvg from "@material-design-icons/svg/round/create_new_folder.svg?raw";
import NoteAddSvg from "@material-design-icons/svg/round/note_add.svg?raw";
import InsertDriveFileSvg from "@material-design-icons/svg/round/insert_drive_file.svg?raw";
import DeleteOutlineSvg from "@material-design-icons/svg/round/delete_outline.svg?raw";
import ContentCopySvg from "@material-design-icons/svg/round/content_copy.svg?raw";
import DownloadSvg from "@material-design-icons/svg/round/download.svg?raw";
import UploadSvg from "@material-design-icons/svg/round/upload.svg?raw";
import SaveSvg from "@material-design-icons/svg/round/save.svg?raw";
import CodeSvg from "@material-design-icons/svg/round/code.svg?raw";
import PlayArrowSvg from "@material-design-icons/svg/round/play_arrow.svg?raw";
import StopSvg from "@material-design-icons/svg/round/stop.svg?raw";
import SettingsSvg from "@material-design-icons/svg/round/settings.svg?raw";
import LightModeSvg from "@material-design-icons/svg/round/light_mode.svg?raw";
import DarkModeSvg from "@material-design-icons/svg/round/dark_mode.svg?raw";
import ViewSidebarSvg from "@material-design-icons/svg/round/view_sidebar.svg?raw";
import HorizontalSplitSvg from "@material-design-icons/svg/round/horizontal_split.svg?raw";
import VerticalSplitSvg from "@material-design-icons/svg/round/vertical_split.svg?raw";
import CompareSvg from "@material-design-icons/svg/round/compare.svg?raw";
import HistorySvg from "@material-design-icons/svg/round/history.svg?raw";
import SearchSvg from "@material-design-icons/svg/round/search.svg?raw";
import EditSvg from "@material-design-icons/svg/round/edit.svg?raw";
import DriveFileRenameOutlineSvg from "@material-design-icons/svg/round/drive_file_rename_outline.svg?raw";
import FileCopySvg from "@material-design-icons/svg/round/file_copy.svg?raw";
import OpenInNewSvg from "@material-design-icons/svg/round/open_in_new.svg?raw";
import WarningAmberSvg from "@material-design-icons/svg/round/warning_amber.svg?raw";
import ErrorOutlineSvg from "@material-design-icons/svg/round/error_outline.svg?raw";
import BoltSvg from "@material-design-icons/svg/round/bolt.svg?raw";
import TabSvg from "@material-design-icons/svg/round/tab.svg?raw";
import LinkSvg from "@material-design-icons/svg/round/link.svg?raw";
import BugReportSvg from "@material-design-icons/svg/outlined/bug_report.svg?raw";
import InfoSvg from "@material-design-icons/svg/round/info.svg?raw";
import RemoveSvg from "@material-design-icons/svg/round/remove.svg?raw";
import AltRouteSvg from "@material-design-icons/svg/round/alt_route.svg?raw";
import CommitSvg from "@material-design-icons/svg/round/commit.svg?raw";
import SouthSvg from "@material-design-icons/svg/round/south.svg?raw";
import NorthSvg from "@material-design-icons/svg/round/north.svg?raw";
import SyncSvg from "@material-design-icons/svg/round/sync.svg?raw";
import Inventory2Svg from "@material-design-icons/svg/round/inventory_2.svg?raw";
import LocalOfferSvg from "@material-design-icons/svg/round/local_offer.svg?raw";
import CloudSvg from "@material-design-icons/svg/round/cloud.svg?raw";
import TerminalSvg from "@material-design-icons/svg/round/terminal.svg?raw";
import StarSvg from "@material-design-icons/svg/round/star.svg?raw";
import AppsSvg from "@material-design-icons/svg/round/apps.svg?raw";
import FavoriteSvg from "@material-design-icons/svg/round/favorite.svg?raw";
import ArrowOutwardSvg from "@material-design-icons/svg/round/arrow_outward.svg?raw";
import CropSquareSvg from "@material-design-icons/svg/round/crop_square.svg?raw";
import FilterNoneSvg from "@material-design-icons/svg/round/filter_none.svg?raw";
import KeySvg from "@material-design-icons/svg/round/key.svg?raw";
import PersonSvg from "@material-design-icons/svg/round/person.svg?raw";
import VerifiedUserSvg from "@material-design-icons/svg/round/verified_user.svg?raw";
import { cx } from "@/shared/lib/css";
import styles from "./icons.module.css";

/** Path markup of an SVG file, without its <svg> wrapper. */
const body = (svg: string) => svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));

const GITHUB =
  "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";

/** Every icon the app uses, by name. */
export const Ic = {
  logo: body(AccountTreeSvg),
  close: body(CloseSvg),
  add: body(AddSvg),
  more: body(MoreVertSvg),
  refresh: body(RefreshSvg),
  collapseAll: body(UnfoldLessSvg),
  expandAll: body(UnfoldMoreSvg),
  up: body(KeyboardArrowUpSvg),
  down: body(KeyboardArrowDownSvg),
  chevronRight: body(ChevronRightSvg),
  chevronLeft: body(ChevronLeftSvg),
  dropDown: body(KeyboardArrowDownSvg),
  check: body(CheckSvg),
  checkCircle: body(CheckCircleSvg),
  cancel: body(CancelSvg),
  folder: body(FolderSvg),
  folderOpen: body(FolderOpenSvg),
  newFolder: body(CreateNewFolderSvg),
  newFile: body(NoteAddSvg),
  file: body(InsertDriveFileSvg),
  delete: body(DeleteOutlineSvg),
  copy: body(ContentCopySvg),
  download: body(DownloadSvg),
  upload: body(UploadSvg),
  save: body(SaveSvg),
  code: body(CodeSvg),
  play: body(PlayArrowSvg),
  stop: body(StopSvg),
  settings: body(SettingsSvg),
  light: body(LightModeSvg),
  dark: body(DarkModeSvg),
  sidebar: body(ViewSidebarSvg),
  splitV: body(HorizontalSplitSvg),
  splitH: body(VerticalSplitSvg),
  compare: body(CompareSvg),
  history: body(HistorySvg),
  search: body(SearchSvg),
  edit: body(EditSvg),
  rename: body(DriveFileRenameOutlineSvg),
  clone: body(FileCopySvg),
  open: body(OpenInNewSvg),
  warning: body(WarningAmberSvg),
  error: body(ErrorOutlineSvg),
  command: body(BoltSvg),
  reveal: body(FolderOpenSvg),
  tab: body(TabSvg),
  link: body(LinkSvg),
  bug: body(BugReportSvg),
  info: body(InfoSvg),
  dash: body(RemoveSvg),
  branch: body(AltRouteSvg),
  commit: body(CommitSvg),
  pull: body(SouthSvg),
  push: body(NorthSvg),
  fetch: body(SyncSvg),
  stash: body(Inventory2Svg),
  tag: body(LocalOfferSvg),
  remote: body(CloudSvg),
  terminal: body(TerminalSvg),
  star: body(StarSvg),
  apps: body(AppsSvg),
  favorite: body(FavoriteSvg),
  arrowOut: body(ArrowOutwardSvg),
  windowMinimize: body(RemoveSvg),
  windowMaximize: body(CropSquareSvg),
  windowRestore: body(FilterNoneSvg),
  key: body(KeySvg),
  person: body(PersonSvg),
  shield: body(VerifiedUserSvg),
  gitHub: `<path d="${GITHUB}"/>`,
} as const;

/** SVG inner markup for a 24x24 view box. */
export type IconData = string;

/** A tinted icon of fixed `size` (default tint: the palette's muted colour). */
export function Ico({
  icon,
  tint = "var(--muted)",
  size = 16,
  className,
}: {
  icon: IconData;
  tint?: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={tint}
      aria-hidden="true"
      className={cx(styles.icon, className)}
      dangerouslySetInnerHTML={{ __html: icon }}
    />
  );
}
