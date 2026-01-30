//src/lib/layout.ts
import ELK, { type ElkNode } from "elkjs/lib/elk.bundled";
import type { Edge, Node } from "reactflow";

export type ElkDirection = "RIGHT" | "LEFT" | "UP" | "DOWN";

const elk = new ELK();

// ✅ Debe coincidir con el tamaño visual real del ConceptNode
// Si sigues viendo overlaps, sube height a 160/170.
export const RF_NODE_SIZE = { width: 280, height: 150 };

export async function layoutWithElk(
  nodes: Node[],
  edges: Edge[],
  direction: ElkDirection = "RIGHT"
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  if (!nodes.length) return { nodes, edges };

  const graph: ElkNode = {
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": direction,

      // ✅ Edge routing más limpio (reduce “cruces” raros y solapes visuales)
      "elk.layered.edgeRouting": "ORTHOGONAL",

      // ✅ Evita compactación agresiva y mejora estabilidad
      "elk.layered.compaction.postCompaction.strategy": "LEFT_RIGHT",
      "elk.layered.compaction.postCompaction.constraint": "NONE",

      // ✅ Espaciados: más aire = menos overlaps
      "elk.spacing.nodeNode": "70",
      "elk.layered.spacing.nodeNodeBetweenLayers": "140",
      "elk.layered.spacing.edgeNodeBetweenLayers": "50",
      "elk.layered.spacing.edgeEdgeBetweenLayers": "35",
      "elk.spacing.componentComponent": "120",

      // ✅ Placement + layering más estables
      "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
      "elk.layered.layering.strategy": "NETWORK_SIMPLEX",

      // ✅ Alineación suave (se ve “ordenado”)
      "elk.layered.nodePlacement.bk.fixedAlignment": "BALANCED",

      // ✅ Padding del grafo (margen alrededor)
      "elk.padding": "[top=60,left=60,bottom=60,right=60]",
    },
    children: nodes.map((n) => ({
      id: n.id,
      width: RF_NODE_SIZE.width,
      height: RF_NODE_SIZE.height,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      sources: [e.source],
      targets: [e.target],
    })),
  };

  const res = await elk.layout(graph);

  const byId = new Map((res.children ?? []).map((c) => [c.id, c]));

  const laidOutNodes = nodes.map((n) => {
    const g = byId.get(n.id);
    return {
      ...n,
      position: { x: g?.x ?? 0, y: g?.y ?? 0 },
      style: { ...(n.style ?? {}), width: RF_NODE_SIZE.width, height: RF_NODE_SIZE.height },
    };
  });

  return { nodes: laidOutNodes, edges };
}
