import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Quiz } from "@/lib/quizSchema";

export type Difficulty = "beginner" | "intermediate" | "advanced";

export type DendriteNode = {
  id: string;
  title: string;
  summary: string;
  difficulty: Difficulty;
  estimatedTime: string;
  generated?: boolean;
  reason?: string;
};

export type DendriteEdge = {
  id: string;
  source: string;
  target: string;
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

  // ✅ playback (no persist)
  isPlayback: boolean;
  setPlayback: (v: boolean) => void;

  graph: DendriteGraph | null;
  selectedNodeId: string | null;

  chats: Record<string, TutorMessage[]>;
  completed: Record<string, boolean>;
  quizzes: Record<string, Quiz | undefined>;

  // ✅ shareable session
  sessionId: string | null;

  setStatus: (s: AnalysisStatus) => void;
  setError: (e: string | null) => void;

  setGraph: (g: DendriteGraph | null) => void;

  selectNode: (id: string | null) => void;
  getSelectedNode: () => DendriteNode | null;

  pushMessage: (nodeId: string, msg: TutorMessage) => void;
  resetChat: (nodeId: string) => void;

  markComplete: (nodeId: string) => void;

  setQuiz: (nodeId: string, quiz: Quiz) => void;
  clearQuiz: (nodeId: string) => void;

  setSessionId: (id: string | null) => void;

  hydrateFromSession: (payload: {
    id: string;
    graph: DendriteGraph;
    chats?: Record<string, TutorMessage[]>;
    completed?: Record<string, boolean>;
    quizzes?: Record<string, Quiz | undefined>;
  }) => void;

  resetAll: () => void;
};

const STORAGE_KEY = "dendrite:v2";

const initial = {
  status: "idle" as AnalysisStatus,
  error: null as string | null,

  isPlayback: false,

  graph: null as DendriteGraph | null,
  selectedNodeId: null as string | null,

  chats: {} as Record<string, TutorMessage[]>,
  completed: {} as Record<string, boolean>,
  quizzes: {} as Record<string, Quiz | undefined>,

  sessionId: null as string | null,
};

export const useDendriteStore = create<DendriteState>()(
  persist(
    (set, get) => ({
      ...initial,

      setStatus: (s) => set({ status: s }),
      setError: (e) => set({ error: e }),

      setPlayback: (v) => set({ isPlayback: v }),

      setGraph: (g) =>
        set({
          graph: g,
          status: g ? "ready" : "idle",
          error: null,
          selectedNodeId: null,
        }),

      selectNode: (id) => set({ selectedNodeId: id }),

      getSelectedNode: () => {
        const st = get();
        if (!st.graph || !st.selectedNodeId) return null;
        return st.graph.nodes.find((n) => n.id === st.selectedNodeId) ?? null;
      },

      pushMessage: (nodeId, msg) =>
        set((s) => ({
          chats: {
            ...s.chats,
            [nodeId]: [...(s.chats[nodeId] ?? []), msg],
          },
        })),

      resetChat: (nodeId) => set((s) => ({ chats: { ...s.chats, [nodeId]: [] } })),

      markComplete: (nodeId) => set((s) => ({ completed: { ...s.completed, [nodeId]: true } })),

      setQuiz: (nodeId, quiz) => set((s) => ({ quizzes: { ...s.quizzes, [nodeId]: quiz } })),

      clearQuiz: (nodeId) =>
        set((s) => {
          const next = { ...s.quizzes };
          delete next[nodeId];
          return { quizzes: next };
        }),

      setSessionId: (id) => set({ sessionId: id }),

      hydrateFromSession: (payload) => {
        set({
          graph: payload.graph,
          chats: payload.chats ?? {},
          completed: payload.completed ?? {},
          quizzes: payload.quizzes ?? {},
          sessionId: payload.id,
          status: "ready",
          error: null,
          selectedNodeId: null,
          isPlayback: false,
        });
      },

      resetAll: () => {
        set({ ...initial });
        if (typeof window !== "undefined") {
          try {
            window.localStorage.removeItem(STORAGE_KEY);
          } catch {}
        }
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),

      partialize: (s) => ({
        graph: s.graph,
        chats: s.chats,
        completed: s.completed,
        quizzes: s.quizzes,
        sessionId: s.sessionId,
      }),

      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.setStatus(state.graph ? "ready" : "idle");
        state.setError(null);
        state.selectNode(null);

        // ✅ importante: nunca iniciar en modo playback
        state.setPlayback(false);
      },
    }
  )
);
