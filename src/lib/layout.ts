import ELK from "elkjs/lib/elk.bundled.js";
import type { Node, Edge } from "reactflow";

const elk = new ELK();

const NODE_W = 280;
const NODE_H = 120;

export async function layoutWithElk(
  nodes: Node[],
  edges: Edge[],
  direction: "RIGHT" | "DOWN" = "RIGHT"
) {
  const graph = {
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": direction,
      "elk.layered.spacing.nodeNodeBetweenLayers": "80",
      "elk.spacing.nodeNode": "40",
    },
    children: nodes.map((n) => ({
      id: n.id,
      width: NODE_W,
      height: NODE_H,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      sources: [e.source],
      targets: [e.target],
    })),
  };

  try {
    const res = await elk.layout(graph as any);

    const byId = new Map<string, { x: number; y: number }>();
    for (const c of (res.children ?? []) as any[]) {
      byId.set(c.id, { x: c.x ?? 0, y: c.y ?? 0 });
    }

    const laidOutNodes = nodes.map((n) => ({
      ...n,
      position: byId.get(n.id) ?? n.position,
    }));

    return { nodes: laidOutNodes, edges };
  } catch {
    // Fallback simple (grid) si ELK truena en runtime
    const cols = 3;
    const gapX = 340;
    const gapY = 180;

    const fallbackNodes = nodes.map((n, i) => ({
      ...n,
      position: {
        x: (i % cols) * gapX,
        y: Math.floor(i / cols) * gapY,
      },
    }));

    return { nodes: fallbackNodes, edges };
  }
}
