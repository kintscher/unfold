import { itemFinal, str } from '../../lib/stream';

export type Tone = 'good' | 'warn' | 'bad';

export interface TreeNode {
  id: string;
  parent?: string;
  /** The answer that leads here from the parent ('' for the root). */
  answer: string;
  kind: 'question' | 'outcome';
  text: string;
  tone?: Tone;
  detail: string;
  depth: number;
  children: string[];
}

export interface Tree {
  root?: TreeNode;
  byId: Map<string, TreeNode>;
  /** Nodes in arrival (depth-first) order. */
  order: TreeNode[];
  levels: number;
}

const TONES: readonly string[] = ['good', 'warn', 'bad'];

/**
 * Builds the tree from streamed nodes. A node joins only once its object is
 * final, and only if its parent is already in the tree (so a depth-first list
 * attaches cleanly and a bad reference is skipped instead of breaking layout).
 */
export function buildTree(raw: readonly unknown[] | undefined, arrayDone: boolean): Tree {
  const byId = new Map<string, TreeNode>();
  const order: TreeNode[] = [];
  let root: TreeNode | undefined;
  let levels = 0;
  const list = raw ?? [];

  for (let i = 0; i < list.length; i++) {
    if (!itemFinal(i, list.length, arrayDone)) break;
    const r = list[i] as Record<string, unknown> | null | undefined;
    if (!r || typeof r !== 'object') continue;
    const id = str(r.id).trim();
    const text = str(r.text).trim();
    if (!id || !text || byId.has(id)) continue;
    const parentId = str(r.parent).trim();
    const tone = str(r.tone);
    const node: TreeNode = {
      id,
      answer: str(r.answer).trim(),
      kind: r.kind === 'outcome' ? 'outcome' : 'question',
      text,
      tone: TONES.includes(tone) ? (tone as Tone) : undefined,
      detail: str(r.detail).trim(),
      depth: 0,
      children: [],
    };

    if (!parentId || !root) {
      // the first parentless node is the root; later orphans are skipped
      if (root || parentId) continue;
      root = node;
    } else {
      const parent = byId.get(parentId);
      if (!parent) continue;
      node.parent = parentId;
      node.depth = parent.depth + 1;
      parent.children.push(id);
    }
    byId.set(id, node);
    order.push(node);
    levels = Math.max(levels, node.depth + 1);
  }
  return { root, byId, order, levels };
}

/** Ids from the root down to `id`. */
export function ancestry(tree: Tree, id: string): string[] {
  const out: string[] = [];
  let n = tree.byId.get(id);
  while (n) {
    out.unshift(n.id);
    n = n.parent ? tree.byId.get(n.parent) : undefined;
  }
  return out;
}

/** The longest prefix of `path` that is still a valid root-down chain in `tree`. */
export function validPath(tree: Tree, path: readonly string[]): string[] {
  if (!tree.root) return [];
  const out = [tree.root.id];
  for (let i = 1; i < path.length; i++) {
    const n = tree.byId.get(path[i]!);
    if (!n || n.parent !== out[out.length - 1]) break;
    out.push(n.id);
  }
  return out;
}

export interface Layout {
  pos: Map<string, { x: number; y: number }>;
  slots: number;
}

/**
 * A left-to-right tidy tree. Leaves take consecutive rows in depth-first
 * order; a question sits midway between its first and last child. Because
 * nodes arrive depth-first, a new node always lands on a new bottom row and
 * only its ancestors move (they glide to re-centre).
 */
export function layoutTree(tree: Tree, colW: number, gap: number, pitch: number): Layout {
  const pos = new Map<string, { x: number; y: number }>();
  let slot = 0;
  const visit = (n: TreeNode): number => {
    const x = n.depth * (colW + gap);
    const kids = n.children.map((c) => tree.byId.get(c)).filter((c): c is TreeNode => !!c);
    let y: number;
    if (kids.length === 0) y = slot++ * pitch;
    else {
      const ys = kids.map(visit);
      y = (ys[0]! + ys[ys.length - 1]!) / 2;
    }
    pos.set(n.id, { x, y });
    return y;
  };
  if (tree.root) visit(tree.root);
  return { pos, slots: Math.max(slot, 1) };
}

/**
 * An elbow connector from a parent's right edge to a child's left edge, via a
 * shared trunk halfway across the gap, with rounded corners. The command list
 * is always the same so `d` can spring between layouts.
 */
export function elbow(x1: number, y1: number, x2: number, y2: number): string {
  const xm = (x1 + x2) / 2;
  const dy = y2 - y1;
  const s = Math.sign(dy);
  const r = Math.min(10, Math.abs(dy) / 2, (x2 - x1) / 2);
  const f = (n: number) => Math.round(n * 10) / 10;
  return [
    `M${f(x1)} ${f(y1)}`,
    `L${f(xm - r)} ${f(y1)}`,
    `Q${f(xm)} ${f(y1)} ${f(xm)} ${f(y1 + s * r)}`,
    `L${f(xm)} ${f(y2 - s * r)}`,
    `Q${f(xm)} ${f(y2)} ${f(xm + r)} ${f(y2)}`,
    `L${f(x2)} ${f(y2)}`,
  ].join(' ');
}
