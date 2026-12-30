import { type ReactNode, useState } from "react";
import type { StatusEntryDto } from "@/ipc/git";
import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { Segmented } from "@/shared/components/segmented";
import { CenteredMessage, SearchBar, Spacer } from "@/shared/components/surfaces";
import { Ic } from "@/shared/theme/icons";
import { allPaths, buildTree, collectDirKeys, compact, type TreeNode } from "./fileTree";
import { DirRow } from "./DirRow";
import { SectionHeader } from "./SectionHeader";
import { StatusRow } from "./StatusRow";
import { cx } from "@/shared/lib/css";
import styles from "./WorkingTree.module.css";

export interface WorkingTreeViewProps {
  entries: StatusEntryDto[];
  selectedPath: string | null;
  selectedStaged: boolean;
  mutating: boolean;
  treeMode: boolean;
  onToggleTreeMode: (v: boolean) => void;
  onSelectFile: (path: string, staged: boolean) => void;
  onStageFile: (path: string) => void;
  onUnstageFile: (path: string) => void;
  onDiscardFile: (path: string, isUntracked: boolean) => void;
  onStageAll: () => void;
  onUnstageAll: () => void;
  repoWorkdir?: string | null;
  onDiscardAll?: (() => void) | null;
  onStageFolder?: ((paths: string[]) => void) | null;
  onUnstageFolder?: ((paths: string[]) => void) | null;
  onUntrackAndIgnore?: ((path: string) => void) | null;
  onPurgeFromHistory?: ((path: string) => void) | null;
}

/** Working tree file list in Staged and Unstaged sections, as a flat list or a compacted tree. */
export function WorkingTreeView(props: WorkingTreeViewProps) {
  const { entries, treeMode, mutating } = props;
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = !q
    ? entries
    : entries.filter(
        (e) =>
          e.path.toLowerCase().includes(q) || !!e.stagedStatus?.toLowerCase().includes(q) || !!e.unstagedStatus?.toLowerCase().includes(q),
      );
  const staged = filtered.filter((e) => e.isStaged);
  const unstaged = filtered.filter((e) => e.isUnstaged);

  const toggleDir = (key: string) =>
    setCollapsed((s) => {
      const next = new Set(s);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  const collapseAll = () => {
    const keys = new Set<string>();
    collectDirKeys(buildTree(staged), "staged", keys);
    collectDirKeys(buildTree(unstaged), "unstaged", keys);
    setCollapsed(keys);
  };

  const statusRow = (e: StatusEntryDto, label: string, depth: number, isStaged: boolean) => (
    <StatusRow
      key={`${isStaged}:${e.path}`}
      entry={e}
      label={label}
      depth={depth}
      repoWorkdir={props.repoWorkdir ?? null}
      code={isStaged ? (e.stagedStatus ?? "M") : (e.unstagedStatus ?? "?")}
      staged={isStaged}
      selected={e.path === props.selectedPath && props.selectedStaged === isStaged}
      onTap={() => props.onSelectFile(e.path, isStaged)}
      onToggle={mutating ? null : () => (isStaged ? props.onUnstageFile(e.path) : props.onStageFile(e.path))}
      onDiscard={isStaged || mutating ? null : () => props.onDiscardFile(e.path, e.unstagedStatus === "?")}
      onUntrackAndIgnore={props.onUntrackAndIgnore ? () => props.onUntrackAndIgnore!(e.path) : null}
      onPurgeFromHistory={props.onPurgeFromHistory ? () => props.onPurgeFromHistory!(e.path) : null}
    />
  );

  const flatten = (node: TreeNode, depth: number, prefix: string, isStaged: boolean, out: ReactNode[]) => {
    for (const name of [...node.dirs.keys()].sort()) {
      const [label, cur] = compact(name, node.dirs.get(name)!);
      const fullKey = `${prefix}/${label}`;
      const isOpen = !collapsed.has(fullKey);
      const folderPaths = allPaths(cur);
      const act = isStaged ? props.onUnstageFolder : props.onStageFolder;
      out.push(
        <DirRow
          key={`dir:${fullKey}`}
          name={label}
          count={folderPaths.length}
          depth={depth}
          open={isOpen}
          staged={isStaged}
          onToggle={() => toggleDir(fullKey)}
          onAction={mutating || !act ? null : () => act(folderPaths)}
        />,
      );
      if (isOpen) flatten(cur, depth + 1, fullKey, isStaged, out);
    }
    for (const e of [...node.files].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))) {
      const parts = e.path.split("/").filter(Boolean);
      const base = parts.length ? (e.path.endsWith("/") ? `${parts[parts.length - 1]}/` : parts[parts.length - 1]) : e.path;
      out.push(statusRow(e, base, depth, isStaged));
    }
  };

  const sectionRows = (list: StatusEntryDto[], isStaged: boolean): ReactNode[] => {
    if (!treeMode) return list.map((e) => statusRow(e, e.path, 0, isStaged));
    const out: ReactNode[] = [];
    flatten(buildTree(list), 0, isStaged ? "staged" : "unstaged", isStaged, out);
    return out;
  };

  return (
    <div className="col fill">
      <SearchBar value={query} onChange={setQuery} placeholder="Filter changes…" rule="shadow">
        {treeMode && entries.length > 0 && (
          <>
            <Tooltip message="Expand all folders">
              <IconBtn icon={Ic.expandAll} size={15} onClick={() => setCollapsed(new Set())} />
            </Tooltip>
            <Tooltip message="Collapse all folders">
              <IconBtn icon={Ic.collapseAll} size={15} onClick={collapseAll} />
            </Tooltip>
          </>
        )}
        <Segmented
          options={["List", "Tree"]}
          selected={treeMode ? "Tree" : "List"}
          onSelect={(v) => props.onToggleTreeMode(v === "Tree")}
        />
      </SearchBar>
      <div className="grow">
        {entries.length === 0 ? (
          <CenteredMessage text="Working tree is clean." padding={24} />
        ) : q && !staged.length && !unstaged.length ? (
          <CenteredMessage text={`No changes match "${query}".`} size={12} padding={20} />
        ) : (
          <div className={cx("scroll fill", styles.list)}>
            <SectionHeader
              label="STAGED"
              count={staged.length}
              actionLabel={staged.length ? "Unstage All" : null}
              onAction={mutating ? null : props.onUnstageAll}
            />
            {sectionRows(staged, true)}
            <Spacer height={10} />
            <SectionHeader
              label="UNSTAGED"
              count={unstaged.length}
              secondaryLabel={unstaged.length && props.onDiscardAll ? "Discard All" : null}
              onSecondary={mutating ? null : props.onDiscardAll}
              actionLabel={unstaged.length ? "Stage All" : null}
              onAction={mutating ? null : props.onStageAll}
            />
            {sectionRows(unstaged, false)}
          </div>
        )}
      </div>
    </div>
  );
}
