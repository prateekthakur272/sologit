import type { CenterTab } from "@/state/repoStore";

/** "Graph" and "Reflog" are aliases that show the history view. */
export const isHistoryTab = (tab: CenterTab) => tab === "History" || tab === "Graph" || tab === "Reflog";
