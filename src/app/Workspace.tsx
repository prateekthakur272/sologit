import { SplitPane } from "@/shared/components/layout";
import { useAppState } from "@/state/context";
import { DetailPane } from "./DetailPane";
import { RepositoryPane } from "./RepositoryPane";

export function Workspace() {
  const state = useAppState();
  if (!state.sidebarVisible) return <DetailPane />;
  return (
    <SplitPane
      vertical={false}
      fraction={state.splitFraction}
      onFraction={(f) => (state.splitFraction = f)}
      first={<RepositoryPane />}
      second={<DetailPane />}
    />
  );
}
