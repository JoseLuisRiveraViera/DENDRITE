"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
  type ReactFlowInstance,
} from "reactflow";
import "reactflow/dist/style.css";
import { toast } from "sonner";

import { ProgressHUD } from "@/components/progress/ProgressHUD";
import { useDendriteStore } from "@/store/dendrite";
import { layoutWithElk } from "@/lib/layout";
import { ConceptNode } from "./ConceptNode";

const nodeTypes = { concept: ConceptNode };

// ✅ Cambia esto si quieres: "all" (2 tonos) o "missing" (solo lo que falta)
const HIGHLIGHT_MODE: "all" | "missing" = "all";

function buildIncoming(edges: Edge[]) {
  const incoming = new Map<string, string[]>();
  for (const e of edges) {
    incoming.set(e.target, [...(incoming.get(e.target) ?? []), e.source]);
  }
  return incoming;
}

function buildEdgeIdByPair(edges: Edge[]) {
  const m = new Map<string, string>();
  for (const e of edges) m.set(`${e.source}->${e.target}`, e.id);
  return m;
}

function computeLockedFromIncoming(
  nodes: Node[],
  incoming: Map<string, string[]>,
  completed: Record<string, boolean>
) {
  const locked = new Map<string, boolean>();
  for (const n of nodes) {
    const prereqs = incoming.get(n.id) ?? [];
    const isUnlocked = prereqs.every((p) => completed[p] === true);
    locked.set(n.id, prereqs.length ? !isUnlocked : false);
  }
  return locked;
}

// ✅ Busca el prereq “más básico” que ya sea desbloqueable
function findFirstUnlockable(
  startId: string,
  incoming: Map<string, string[]>,
  completed: Record<string, boolean>,
  visited = new Set<string>()
): string | null {
  if (visited.has(startId)) return null;
  visited.add(startId);

  const prereqs = incoming.get(startId) ?? [];
  const missing = prereqs.filter((p) => completed[p] !== true);

  if (missing.length === 0) return startId;

  for (const m of missing) {
    const res = findFirstUnlockable(m, incoming, completed, visited);
    if (res) return res;
  }
  return null;
}

type HighlightInfo = {
  targetId: string;
  requiredNodeIds: Set<string>;
  missingNodeIds: Set<string>;
  completedReqNodeIds: Set<string>;
  requiredEdgeIds: Set<string>;
  missingEdgeIds: Set<string>;
};

function computeHighlight(
  targetId: string,
  incoming: Map<string, string[]>,
  edgeIdByPair: Map<string, string>,
  completed: Record<string, boolean>
): HighlightInfo {
  const requiredNodeIds = new Set<string>();
  const missingNodeIds = new Set<string>();
  const completedReqNodeIds = new Set<string>();
  const requiredEdgeIds = new Set<string>();
  const missingEdgeIds = new Set<string>();

  requiredNodeIds.add(targetId);

  const dfs = (id: string, visited = new Set<string>()) => {
    if (visited.has(id)) return;
    visited.add(id);

    const prereqs = incoming.get(id) ?? [];
    for (const p of prereqs) {
      requiredNodeIds.add(p);

      const ok = completed[p] === true;
      if (ok) completedReqNodeIds.add(p);
      else missingNodeIds.add(p);

      const eid = edgeIdByPair.get(`${p}->${id}`);
      if (eid) {
        requiredEdgeIds.add(eid);
        if (!ok) missingEdgeIds.add(eid);
      }

      dfs(p, visited);
    }
  };

  dfs(targetId);

  return {
    targetId,
    requiredNodeIds,
    missingNodeIds,
    completedReqNodeIds,
    requiredEdgeIds,
    missingEdgeIds,
  };
}

export function GraphCanvas() {
  const graph = useDendriteStore((s) => s.graph);
  const status = useDendriteStore((s) => s.status);
  const error = useDendriteStore((s) => s.error);
  const completed = useDendriteStore((s) => s.completed);
  const selectNode = useDendriteStore((s) => s.selectNode);

  const [rfNodes, setRfNodes] = useState<Node[]>([]);
  const [rfEdges, setRfEdges] = useState<Edge[]>([]);
  const rfRef = useRef<ReactFlowInstance | null>(null);

  // ✅ locked focus (para highlight)
  const [lockedFocusId, setLockedFocusId] = useState<string | null>(null);

  const base = useMemo(() => {
    if (!graph) return null;

    const nodes: Node[] = graph.nodes.map((n) => ({
      id: n.id,
      type: "concept",
      position: { x: 0, y: 0 },
      data: {
        title: n.title,
        summary: n.summary,
        difficulty: n.difficulty,
        estimatedTime: n.estimatedTime,
        generated: n.generated,
        reason: n.reason,
      },
    }));

    const edges: Edge[] = graph.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
    }));

    return { nodes, edges };
  }, [graph]);

  const titleById = useMemo(() => {
    const m = new Map<string, string>();
    if (!base) return m;
    for (const n of base.nodes) m.set(n.id, String((n.data as any)?.title ?? n.id));
    return m;
  }, [base]);

  const incoming = useMemo(() => buildIncoming(base?.edges ?? []), [base]);
  const edgeIdByPair = useMemo(() => buildEdgeIdByPair(base?.edges ?? []), [base]);

  const highlight = useMemo(() => {
    if (!base || !lockedFocusId) return null;
    return computeHighlight(lockedFocusId, incoming, edgeIdByPair, completed);
  }, [base, lockedFocusId, incoming, edgeIdByPair, completed]);

  // si cambia el graph, limpia focus
  useEffect(() => {
    setLockedFocusId(null);
  }, [graph]);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!base) {
        setRfNodes([]);
        setRfEdges([]);
        return;
      }

      const lockedMap = computeLockedFromIncoming(base.nodes, incoming, completed);

      const decoratedNodes = base.nodes.map((n) => ({
        ...n,
        data: {
          ...(n.data as any),
          locked: lockedMap.get(n.id) ?? false,
          completed: completed[n.id] === true,
        },
      }));

      const laidOut = await layoutWithElk(decoratedNodes, base.edges, "RIGHT");
      if (cancelled) return;

      const viewSet =
        !highlight
          ? null
          : HIGHLIGHT_MODE === "missing"
            ? new Set<string>([highlight.targetId, ...Array.from(highlight.missingNodeIds)])
            : highlight.requiredNodeIds;

      const nodesFinal = laidOut.nodes.map((n) => {
        const isTarget = Boolean(highlight && highlight.targetId === n.id);
        const isMissing = Boolean(highlight && highlight.missingNodeIds.has(n.id));
        const isCompletedReq = Boolean(highlight && highlight.completedReqNodeIds.has(n.id));

        const isDim = Boolean(viewSet && !viewSet.has(n.id));
        const cls = ["transition-all duration-200", isDim ? "opacity-25" : ""]
          .filter(Boolean)
          .join(" ");

        const highlightKind =
          !highlight
            ? null
            : isTarget
              ? "target"
              : isMissing
                ? "missing"
                : isCompletedReq
                  ? "completed"
                  : null;

        return {
          ...n,
          className: cls,
          data: {
            ...(n.data as any),
            highlight: highlightKind,
          },
        };
      });

      const edgesFinal = laidOut.edges.map((e) => {
        if (!highlight) return e;

        const onPath = highlight.requiredEdgeIds.has(e.id);
        const missingEdge = highlight.missingEdgeIds.has(e.id);

        if (missingEdge) {
          return {
            ...e,
            animated: true,
            style: { strokeWidth: 3.25, strokeOpacity: 0.95 },
          };
        }

        if (onPath) {
          return {
            ...e,
            animated: false,
            style: { strokeWidth: 2.25, strokeOpacity: 0.45 },
          };
        }

        return { ...e, animated: false, style: { strokeOpacity: 0.12 } };
      });

      setRfNodes(nodesFinal);
      setRfEdges(edgesFinal);
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [base, incoming, completed, highlight]);

  // ✅ fitView cuando ya existan nodos (layout async)
  useEffect(() => {
    const rf = rfRef.current;
    if (!rf) return;
    if (rfNodes.length === 0) return;

    const t = setTimeout(() => {
      try {
        rf.fitView({ padding: 0.2, duration: 350 });
      } catch {}
    }, 0);

    return () => clearTimeout(t);
  }, [rfNodes.length]);

  if (status === "idle") {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        Open the Chaos Bucket to ingest content.
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        Analyzing resources with Gemini...
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-destructive">
        {error ?? "Unknown error."}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      {/* ✅ WOW HUD */}
      <ProgressHUD
  onStartNode={(id) => {
    setLockedFocusId(null);
    const rf = rfRef.current;
    if (rf) {
      const n = rf.getNode(id);
      if (n) {
        try {
          rf.fitView({ nodes: [n], padding: 0.4, duration: 450 });
        } catch {}
      }
    }
    selectNode(id);
  }}
/>


      {/* contador nodes/edges */}
      <div className="absolute left-3 top-3 z-10 rounded-md border bg-background/80 px-2 py-1 text-xs text-muted-foreground">
        {rfNodes.length} nodes • {rfEdges.length} edges
      </div>

      <ReactFlow
        style={{ width: "100%", height: "100%" }}
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        onInit={(inst) => {
          rfRef.current = inst;
        }}
        onPaneClick={() => setLockedFocusId(null)}
        onNodeClick={(_, node) => {
          const locked = Boolean((node.data as any)?.locked);

          if (locked) {
            if (!base) return;

            const nextFocus = lockedFocusId === node.id ? null : node.id;
            setLockedFocusId(nextFocus);

            const prereqs = incoming.get(node.id) ?? [];
            const missing = prereqs.filter((p) => completed[p] !== true);

            const missingNames = missing
              .map((id) => titleById.get(id) ?? id)
              .slice(0, 4)
              .join(", ");

            let next: string | null = null;
            for (const m of missing) {
              next = findFirstUnlockable(m, incoming, completed);
              if (next) break;
            }

            // Fit view al sub-árbol (cuando activas highlight)
            if (nextFocus) {
              const info = computeHighlight(node.id, incoming, edgeIdByPair, completed);
              const rf = rfRef.current;
              if (rf) {
                const ids =
                  HIGHLIGHT_MODE === "missing"
                    ? new Set<string>([info.targetId, ...Array.from(info.missingNodeIds)])
                    : info.requiredNodeIds;

                const nodesToFit = Array.from(ids)
                  .map((id) => rf.getNode(id))
                  .filter(Boolean) as any[];

                if (nodesToFit.length) {
                  try {
                    rf.fitView({ nodes: nodesToFit, padding: 0.35, duration: 450 });
                  } catch {}
                }
              }
            }

            toast("Locked node", {
              description:
                missing.length > 0
                  ? `Missing prerequisites: ${missingNames}${missing.length > 4 ? "…" : ""}`
                  : "Complete prerequisites first.",
              action: next
                ? {
                    label: "Open prerequisite",
                    onClick: () => {
                      // seguridad extra: solo si ya es “aprendible”
                      const nextMissing = (incoming.get(next!) ?? []).filter(
                        (p) => completed[p] !== true
                      );
                      if (nextMissing.length > 0) {
                        toast.message("Still locked", {
                          description: "That prerequisite also has missing prerequisites.",
                        });
                        return;
                      }

                      setLockedFocusId(null);

                      const rf = rfRef.current;
                      if (rf) {
                        const n = rf.getNode(next!);
                        if (n) {
                          try {
                            rf.fitView({ nodes: [n], padding: 0.4, duration: 450 });
                          } catch {}
                        }
                      }
                      selectNode(next!);
                    },
                  }
                : undefined,
            });

            return;
          }

          setLockedFocusId(null);
          selectNode(node.id);
        }}
      >
        <Background />
        <Controls />
        <MiniMap />
      </ReactFlow>
    </div>
  );
}
