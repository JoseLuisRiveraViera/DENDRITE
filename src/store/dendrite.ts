import { create } from "zustand";
import type { Quiz } from "@/lib/quizSchema";

export type Difficulty = "beginner" | "intermediate" | "advanced";

export type DendriteNode = {
  id: string;
  title: string;
  summary: string;
  difficulty: Difficulty;
  estimatedTime: string;
  generated?: boolean; // ghost nodes
  reason?: string; // why this ghost node exists
};

export type DendriteEdge = {
  id: string;
  source: string; // prerequisite
  target: string; // dependent
};

export type DendriteGraph = {
  nodes: DendriteNode[];
  edges: DendriteEdge[];
};

export type TutorMessage = { role: "user" | "assistant"; text: string };

export type AnalysisStatus = "idle" | "loading" | "ready" | "error";

type DendriteState = {
  status: AnalysisStatus;
  error: string | null;

  graph: DendriteGraph | null;
  selectedNodeId: string | null;

  chats: Record<string, TutorMessage[]>;
  completed: Record<string, boolean>;

  // ✅ Quiz by nodeId
  quizzes: Record<string, Quiz | undefined>;

  setStatus: (status: AnalysisStatus) => void;
  setError: (error: string | null) => void;
  setGraph: (graph: DendriteGraph | null) => void;

  selectNode: (nodeId: string | null) => void;
  getSelectedNode: () => DendriteNode | null;

  pushMessage: (nodeId: string, msg: TutorMessage) => void;
  resetChat: (nodeId: string) => void;

  markComplete: (nodeId: string) => void;

  setQuiz: (nodeId: string, quiz: Quiz) => void;
  clearQuiz: (nodeId: string) => void;
};

export const useDendriteStore = create<DendriteState>((set, get) => ({
  status: "idle",
  error: null,

  graph: null,
  selectedNodeId: null,

  chats: {},
  completed: {},

  quizzes: {},

  setStatus: (status) => set({ status }),
  setError: (error) => set({ error }),

  setGraph: (graph) =>
    set({
      graph,
      status: graph ? "ready" : "idle",
      error: null,
    }),

  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),

  getSelectedNode: () => {
    const { graph, selectedNodeId } = get();
    if (!graph || !selectedNodeId) return null;
    return graph.nodes.find((n) => n.id === selectedNodeId) ?? null;
  },

  pushMessage: (nodeId, msg) =>
    set((s) => {
      const prev = s.chats[nodeId] ?? [];
      return {
        chats: {
          ...s.chats,
          [nodeId]: [...prev, msg],
        },
      };
    }),

  resetChat: (nodeId) =>
    set((s) => ({
      chats: { ...s.chats, [nodeId]: [] },
    })),

  markComplete: (nodeId) =>
    set((s) => ({
      completed: { ...s.completed, [nodeId]: true },
    })),

  setQuiz: (nodeId, quiz) =>
    set((s) => ({
      quizzes: { ...s.quizzes, [nodeId]: quiz },
    })),

  clearQuiz: (nodeId) =>
    set((s) => {
      const next = { ...s.quizzes };
      delete next[nodeId];
      return { quizzes: next };
    }),
}));
