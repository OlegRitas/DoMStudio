import { HtmlElementNode } from '../types/studio';
import { sanitizeClassName } from './cssGenerator';

export function createNodeId(prefix = 'el'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

export function findNodeById(
  nodes: HtmlElementNode[],
  id: string
): HtmlElementNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNodeById(node.children, id);
    if (found) return found;
  }
  return null;
}

export function findParentId(
  nodes: HtmlElementNode[],
  targetId: string,
  parentId: string | null = null
): string | null {
  for (const node of nodes) {
    if (node.id === targetId) return parentId;
    const found = findParentId(node.children, targetId, node.id);
    if (found !== undefined && found !== null) return found;
    if (node.children.some((c) => c.id === targetId)) return node.id;
  }
  return null;
}

export function updateNodeInTree(
  nodes: HtmlElementNode[],
  id: string,
  updater: (node: HtmlElementNode) => HtmlElementNode
): HtmlElementNode[] {
  return nodes.map((node) => {
    if (node.id === id) {
      return updater(node);
    }
    if (node.children.length > 0) {
      return {
        ...node,
        children: updateNodeInTree(node.children, id, updater),
      };
    }
    return node;
  });
}

export function removeNodeFromTree(
  nodes: HtmlElementNode[],
  id: string
): HtmlElementNode[] {
  return nodes
    .filter((node) => node.id !== id)
    .map((node) => ({
      ...node,
      children: removeNodeFromTree(node.children, id),
    }));
}

export function insertNodeIntoParent(
  nodes: HtmlElementNode[],
  parentId: string | null,
  newNode: HtmlElementNode
): HtmlElementNode[] {
  if (!parentId) {
    return [...nodes, newNode];
  }
  return nodes.map((node) => {
    if (node.id === parentId) {
      return {
        ...node,
        children: [...node.children, newNode],
      };
    }
    if (node.children.length > 0) {
      return {
        ...node,
        children: insertNodeIntoParent(node.children, parentId, newNode),
      };
    }
    return node;
  });
}

export function cloneNodeWithFreshIds(node: HtmlElementNode): HtmlElementNode {
  const suffix = Math.random().toString(36).slice(2, 5);
  return {
    ...node,
    id: createNodeId(node.tag),
    name: `${node.name} (копия)`,
    className: sanitizeClassName(`${node.className}-${suffix}`),
    styles: { ...node.styles },
    hoverStyles: node.hoverStyles ? { ...node.hoverStyles } : undefined,
    activeStyles: node.activeStyles ? { ...node.activeStyles } : undefined,
    animation: node.animation ? { ...node.animation } : undefined,
    attributes: node.attributes ? { ...node.attributes } : undefined,
    children: node.children.map(cloneNodeWithFreshIds),
  };
}

export function moveNodeInSiblings(
  nodes: HtmlElementNode[],
  id: string,
  direction: 'up' | 'down'
): HtmlElementNode[] {
  const idx = nodes.findIndex((n) => n.id === id);
  if (idx !== -1) {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= nodes.length) return nodes;
    const copy = [...nodes];
    const [item] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, item);
    return copy;
  }
  return nodes.map((n) => ({
    ...n,
    children: moveNodeInSiblings(n.children, id, direction),
  }));
}

export function collectAllClassNames(nodes: HtmlElementNode[]): Set<string> {
  const set = new Set<string>();
  for (const n of nodes) {
    set.add(n.className);
    for (const c of collectAllClassNames(n.children)) {
      set.add(c);
    }
  }
  return set;
}

export function ensureUniqueClassName(
  nodes: HtmlElementNode[],
  base: string
): string {
  const existing = collectAllClassNames(nodes);
  const clean = sanitizeClassName(base);
  if (!existing.has(clean)) return clean;
  let counter = 2;
  while (existing.has(`${clean}-${counter}`)) {
    counter++;
  }
  return `${clean}-${counter}`;
}
