export type Difficulty = "beginner" | "intermediate" | "advanced";
import type { Quiz } from "@/lib/quizSchema";

export type DendriteNode = {
  id: string;
  title: string;
  summary: string;
  difficulty: Difficulty;
  estimatedTime: string;
  generated?: boolean; // ghost nodes
  reason?: string; // ✅ why this ghost node exists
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
