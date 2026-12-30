import type { StatusEntryDto } from "@/ipc/git";

export interface TreeNode {
  dirs: Map<string, TreeNode>;
  files: StatusEntryDto[];
}

const newNode = (): TreeNode => ({ dirs: new Map(), files: [] });

export const allPaths = (n: TreeNode): string[] => [...n.files.map((f) => f.path), ...[...n.dirs.values()].flatMap(allPaths)];

export function buildTree(entries: StatusEntryDto[]): TreeNode {
  const root = newNode();
  for (const e of entries) {
    const parts = e.path.split("/").filter(Boolean);
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      let next = cur.dirs.get(parts[i]);
      if (!next) cur.dirs.set(parts[i], (next = newNode()));
      cur = next;
    }
    cur.files.push(e);
  }
  return root;
}

/** Compacts single-child directory chains (e.g. `lib/ui/components`). */
export function compact(name: string, node: TreeNode): [string, TreeNode] {
  let label = name;
  let cur = node;
  while (cur.dirs.size === 1 && cur.files.length === 0) {
    const [k, v] = cur.dirs.entries().next().value!;
    label = `${label}/${k}`;
    cur = v;
  }
  return [label, cur];
}

export function collectDirKeys(node: TreeNode, prefix: string, out: Set<string>) {
  for (const [name, child] of node.dirs) {
    const [label, cur] = compact(name, child);
    const key = `${prefix}/${label}`;
    out.add(key);
    collectDirKeys(cur, key, out);
  }
}
