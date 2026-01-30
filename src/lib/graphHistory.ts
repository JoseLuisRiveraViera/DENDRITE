import type { DendriteGraph } from "@/store/dendrite";

export type GraphSnapshot = {
  id: string;
  createdAt: number;
  label: string;
  graph: DendriteGraph;
  nodes: number;
  edges: number;
  signature: string;
};

const KEY = "dendrite:history:v1";
const LIMIT = 12;

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function uuid() {
  // compat
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g: any = globalThis as any;
  if (g?.crypto?.randomUUID) return g.crypto.randomUUID();
  return `snap_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function signatureOf(graph: DendriteGraph) {
  const nodeIds = [...graph.nodes.map((n) => n.id)].sort().join("|");
  const edges = [...graph.edges.map((e) => `${e.source}->${e.target}`)].sort().join("|");
  return `${nodeIds}__${edges}`;
}

export function listSnapshots(): GraphSnapshot[] {
  if (typeof window === "undefined") return [];
  const data = safeParse<GraphSnapshot[]>(window.localStorage.getItem(KEY));
  return Array.isArray(data) ? data : [];
}

function writeSnapshots(s: GraphSnapshot[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

export function saveSnapshot(graph: DendriteGraph, label?: string): GraphSnapshot | null {
  if (typeof window === "undefined") return null;

  const now = Date.now();
  const sig = signatureOf(graph);
  const existing = listSnapshots();

  // evita duplicado inmediato
  if (existing[0]?.signature === sig) return existing[0];

  const snap: GraphSnapshot = {
    id: uuid(),
    createdAt: now,
    label:
      label ??
      `Generated ${new Date(now).toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })}`,
    graph,
    nodes: graph.nodes.length,
    edges: graph.edges.length,
    signature: sig,
  };

  const next = [snap, ...existing].slice(0, LIMIT);
  writeSnapshots(next);
  return snap;
}

export function getSnapshot(id: string): GraphSnapshot | null {
  return listSnapshots().find((s) => s.id === id) ?? null;
}

export function deleteSnapshot(id: string) {
  const next = listSnapshots().filter((s) => s.id !== id);
  writeSnapshots(next);
}

export function clearSnapshots() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
}

export function diffGraphs(a: DendriteGraph, b: DendriteGraph) {
  const aNodes = new Map(a.nodes.map((n) => [n.id, n]));
  const bNodes = new Map(b.nodes.map((n) => [n.id, n]));
  const aEdges = new Set(a.edges.map((e) => `${e.source}->${e.target}`));
  const bEdges = new Set(b.edges.map((e) => `${e.source}->${e.target}`));

  const addedNodes = [...bNodes.keys()].filter((id) => !aNodes.has(id));
  const removedNodes = [...aNodes.keys()].filter((id) => !bNodes.has(id));

  const changedNodes = [...bNodes.keys()]
    .filter((id) => aNodes.has(id))
    .map((id) => {
      const A = aNodes.get(id)!;
      const B = bNodes.get(id)!;

      const changes: string[] = [];
      if (A.title !== B.title) changes.push("title");
      if (A.summary !== B.summary) changes.push("summary");
      if (A.difficulty !== B.difficulty) changes.push("difficulty");
      if (A.estimatedTime !== B.estimatedTime) changes.push("estimatedTime");
      if (!!A.generated !== !!B.generated) changes.push("generated");
      if ((A.reason ?? "") !== (B.reason ?? "")) changes.push("reason");

      return changes.length ? { id, before: A, after: B, changes } : null;
    })
    .filter(Boolean) as Array<{ id: string; before: any; after: any; changes: string[] }>;

  const addedEdges = [...bEdges].filter((k) => !aEdges.has(k));
  const removedEdges = [...aEdges].filter((k) => !bEdges.has(k));

  return {
    nodes: { added: addedNodes, removed: removedNodes, changed: changedNodes },
    edges: { added: addedEdges, removed: removedEdges },
  };
}
