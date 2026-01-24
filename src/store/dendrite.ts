import { create } from "zustand";
import type { DendriteGraph, DendriteNode, TutorMessage } from "@/types/dendrite";

type State = {
  graph: DendriteGraph | null;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;

  selectedNodeId: string | null;
  completed: Record<string, boolean>;

  chats: Record<string, TutorMessage[]>;

  setGraph: (g: DendriteGraph) => void;
  setStatus: (s: State["status"], error?: string | null) => void;

  selectNode: (id: string | null) => void;
  markComplete: (id: string) => void;

  pushMessage: (nodeId: string, msg: TutorMessage) => void;
  resetChat: (nodeId: string) => void;

  getSelectedNode: () => DendriteNode | null;
};

export const useDendriteStore = create<State>((set, get) => ({
  graph: null,
  status: "idle",
  error: null,

  selectedNodeId: null,
  completed: {},

  chats: {},

  setGraph: (g) => set({ graph: g, status: "ready", error: null }),
  setStatus: (s, error = null) => set({ status: s, error }),

  selectNode: (id) => set({ selectedNodeId: id }),
  markComplete: (id) =>
    set((st) => ({ completed: { ...st.completed, [id]: true } })),

  pushMessage: (nodeId, msg) =>
    set((st) => ({
      chats: {
        ...st.chats,
        [nodeId]: [...(st.chats[nodeId] ?? []), msg],
      },
    })),

  resetChat: (nodeId) =>
    set((st) => ({
      chats: { ...st.chats, [nodeId]: [] },
    })),

  getSelectedNode: () => {
    const st = get();
    const id = st.selectedNodeId;
    if (!id || !st.graph) return null;
    return st.graph.nodes.find((n) => n.id === id) ?? null;
  },
}));
