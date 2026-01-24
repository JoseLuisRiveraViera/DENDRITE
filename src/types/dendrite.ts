export type Difficulty = "beginner" | "intermediate" | "advanced";

export type DendriteNode = {
  id: string;
  title: string;
  summary: string;
  difficulty: Difficulty;
  estimatedTime: string; // e.g. "15 min"
  generated?: boolean; // ghost nodes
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
