"use client";

import { useMemo } from "react";
import { useDendriteStore } from "@/store/dendrite";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Sparkles, Play } from "lucide-react";

type Props = {
  onStartNode?: (id: string) => void; // ✅ micro-upgrade: centrar + abrir
};

function computeIncoming(edges: { source: string; target: string }[]) {
  const incoming = new Map<string, string[]>();
  for (const e of edges) {
    incoming.set(e.target, [...(incoming.get(e.target) ?? []), e.source]);
  }
  return incoming;
}

function computeOutgoing(edges: { source: string; target: string }[]) {
  const out = new Map<string, string[]>();
  for (const e of edges) {
    out.set(e.source, [...(out.get(e.source) ?? []), e.target]);
  }
  return out;
}

function isUnlocked(nodeId: string, incoming: Map<string, string[]>, completed: Record<string, boolean>) {
  const prereqs = incoming.get(nodeId) ?? [];
  return prereqs.every((p) => completed[p] === true);
}

// “impact”: cuántos nodos desbloquea (directos) si lo completas
function impactScore(
  nodeId: string,
  incoming: Map<string, string[]>,
  outgoing: Map<string, string[]>,
  completed: Record<string, boolean>
) {
  const dependents = outgoing.get(nodeId) ?? [];
  let score = 0;

  for (const d of dependents) {
    const prereqs = incoming.get(d) ?? [];
    const missing = prereqs.filter((p) => completed[p] !== true);
    if (missing.length === 1 && missing[0] === nodeId) score += 1;
  }
  return score;
}

export function ProgressHUD({ onStartNode }: Props) {
  const graph = useDendriteStore((s) => s.graph);
  const completed = useDendriteStore((s) => s.completed);
  const selectNode = useDendriteStore((s) => s.selectNode);

  const stats = useMemo(() => {
    if (!graph) return null;

    const total = graph.nodes.length;
    const learned = graph.nodes.filter((n) => completed[n.id] === true).length;
    const ghost = graph.nodes.filter((n) => n.generated).length;

    const incoming = computeIncoming(graph.edges);
    const outgoing = computeOutgoing(graph.edges);

    const candidates = graph.nodes
      .filter((n) => completed[n.id] !== true)
      .filter((n) => isUnlocked(n.id, incoming, completed));

    const best = candidates
      .map((n) => ({
        node: n,
        impact: impactScore(n.id, incoming, outgoing, completed),
      }))
      .sort((a, b) => {
        if (b.impact !== a.impact) return b.impact - a.impact;
        const ag = a.node.generated ? 1 : 0;
        const bg = b.node.generated ? 1 : 0;
        return bg - ag;
      })[0]?.node;

    return { total, learned, ghost, best };
  }, [graph, completed]);

  if (!stats || !graph) return null;

  const pct = stats.total > 0 ? Math.round((stats.learned / stats.total) * 100) : 0;

  return (
    <div className="pointer-events-none absolute right-3 top-3 z-20 w-[320px]">
      <Card className="pointer-events-auto p-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-medium">Learning Progress</div>
          <div className="text-xs text-muted-foreground">
            {stats.learned}/{stats.total}
          </div>
        </div>

        <div className="mt-2">
          <Progress value={pct} />
          <div className="mt-1 text-xs text-muted-foreground">{pct}% completed</div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
          <span className="rounded-full border px-2 py-0.5">ghost: {stats.ghost}</span>
          <span className="rounded-full border px-2 py-0.5">source: {stats.total - stats.ghost}</span>
        </div>

        <div className="mt-3 rounded-lg border bg-muted/40 p-2">
          <div className="flex items-center gap-2 text-xs font-medium">
            <Sparkles className="h-4 w-4" />
            Next best action
          </div>

          {stats.best ? (
            <div className="mt-2">
              <div className="text-sm font-semibold leading-tight">{stats.best.title}</div>
              <div className="mt-1 text-xs text-muted-foreground line-clamp-2">{stats.best.summary}</div>

              <div className="mt-2 flex justify-end">
                <Button
                  size="sm"
                  className="h-7 gap-2"
                  onClick={() => {
                    if (onStartNode) onStartNode(stats.best!.id);
                    else selectNode(stats.best!.id);
                  }}
                >
                  <Play className="h-4 w-4" />
                  Start next
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-2 text-xs text-muted-foreground">
              No unlocked nodes left. Finish prerequisites to continue.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
