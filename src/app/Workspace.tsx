import { SplitPane } from "@/shared/components/layout";
import { useAppStore } from "@/state/appStore";
import { DetailPane } from "./DetailPane";
import { RepositoryPane } from "./RepositoryPane";

export function Workspace() {
  const sidebarVisible = useAppStore((s) => s.sidebarVisible);
  const splitFraction = useAppStore((s) => s.splitFraction);
  const setSplitFraction = useAppStore((s) => s.setSplitFraction);
  if (!sidebarVisible) return <DetailPane />;
  return (
    <SplitPane vertical={false} fraction={splitFraction} onFraction={setSplitFraction} first={<RepositoryPane />} second={<DetailPane />} />
  );
}
