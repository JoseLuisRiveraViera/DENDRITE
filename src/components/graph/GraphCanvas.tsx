"use client";

import { useEffect, useMemo, useState } from "react";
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

import { useDendriteStore } from "@/store/dendrite";
import { layoutWithElk } from "@/lib/layout";
import { ConceptNode } from "./ConceptNode";

const nodeTypes = { concept: ConceptNode };

function computeLockInfo(nodes: Node[], edges: Edge[], completed: Record<string, boolean>) {
  const incoming = new Map<string, string[]>();
  for (const e of edges) {
    incoming.set(e.target, [...(incoming.get(e.target) ?? []), e.source]);
  }

  const locked = new Map<string, boolean>();
  const missing = new Map<string, string[]>();

  for (const n of nodes) {
    const prereqs = incoming.get(n.id) ?? [];
    const missingPrereqs = prereqs.filter((p) => completed[p] !== true);
    const isLocked = prereqs.length ? missingPrereqs.length > 0 : false;
    locked.set(n.id, isLocked);
    missing.set(n.id, missingPrereqs);
  }

  return { locked, missing };
}

export function GraphCanvas() {
  const graph = useDendriteStore((s) => s.graph);
  const status = useDendriteStore((s) => s.status);
  const error = useDendriteStore((s) => s.error);
  const completed = useDendriteStore((s) => s.completed);
  const selectNode = useDendriteStore((s) => s.selectNode);

  const [rfNodes, setRfNodes] = useState<Node[]>([]);
  const [rfEdges, setRfEdges] = useState<Edge[]>([]);
  const [rf, setRf] = useState<ReactFlowInstance | null>(null);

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
        reason: n.reason, // ✅ NEW
      },
    }));

    const edges: Edge[] = graph.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
    }));

    return { nodes, edges };
  }, [graph]);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!base) {
        setRfNodes([]);
        setRfEdges([]);
        return;
      }

      const { locked, missing } = computeLockInfo(base.nodes, base.edges, completed);

      const decoratedNodes = base.nodes.map((n) => ({
        ...n,
        data: {
          ...(n.data as any),
          locked: locked.get(n.id) ?? false,
          missingPrereqs: missing.get(n.id) ?? [],
          completed: completed[n.id] === true,
        },
      }));

      const laidOut = await layoutWithElk(decoratedNodes, base.edges, "RIGHT");
      if (!cancelled) {
        setRfNodes(laidOut.nodes);
        setRfEdges(laidOut.edges);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [base, completed]);

  useEffect(() => {
    if (!rf) return;
    if (rfNodes.length === 0) return;

    const t = setTimeout(() => {
      try {
        rf.fitView({ padding: 0.2, duration: 400 });
      } catch {}
    }, 0);

    return () => clearTimeout(t);
  }, [rf, rfNodes.length]);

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
    <div className="relative h-full w-full min-h-0">
      <div className="absolute left-3 top-3 z-10 rounded-md border bg-background/80 px-2 py-1 text-xs text-muted-foreground">
        {rfNodes.length} nodes • {rfEdges.length} edges
      </div>

      <ReactFlow
        className="h-full w-full"
        style={{ width: "100%", height: "100%" }}
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        onInit={setRf}
        onNodeClick={(_, node) => {
          const locked = Boolean((node.data as any)?.locked);
          if (locked) {
            const ids = ((node.data as any)?.missingPrereqs ?? []) as string[];
            toast.message("Locked node", {
              description: ids.length
                ? `Missing prerequisites: ${ids.join(", ")}`
                : "Complete prerequisites first.",
            });
            return;
          }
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
