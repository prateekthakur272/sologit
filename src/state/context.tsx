/** Makes the two observable stores available to the component tree. */
import { createContext, type ReactNode, useContext, useMemo } from "react";
import { useListen } from "@/shared/lib/store";
import type { AppState } from "./appState";
import type { RepoController } from "./repoController";

interface Stores {
  state: AppState;
  repo: RepoController;
}

const StoreContext = createContext<Stores | null>(null);

export function AppProvider({ state, repo, children }: Stores & { children: ReactNode }) {
  const stores = useMemo(() => ({ state, repo }), [state, repo]);
  return <StoreContext.Provider value={stores}>{children}</StoreContext.Provider>;
}

function useStoreContext(): Stores {
  const stores = useContext(StoreContext);
  if (!stores) throw new Error("AppProvider is missing above this component.");
  return stores;
}

/** App-wide state (settings, repositories, dialogs, toasts). Re-renders on every change. */
export function useAppState(): AppState {
  const { state } = useStoreContext();
  useListen(state);
  return state;
}

/** The open repository and its Git operations. Re-renders on every change. */
export function useRepo(): RepoController {
  const { repo } = useStoreContext();
  useListen(repo);
  return repo;
}
