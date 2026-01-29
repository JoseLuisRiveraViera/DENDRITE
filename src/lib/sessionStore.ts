import "server-only";
import { kv } from "@/lib/kv";
import type { DendriteGraph, TutorMessage } from "@/types/dendrite";
import type { Quiz } from "@/lib/quizSchema";

export type DendriteSession = {
  id: string;
  graph: DendriteGraph;
  chats: Record<string, TutorMessage[]>;
  completed: Record<string, boolean>;
  quizzes: Record<string, Quiz | undefined>;
  createdAt: string;
  updatedAt: string;
};

const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 días
const keyOf = (id: string) => `dendrite:session:${id}`;

export async function createSession(payload: Omit<DendriteSession, "id" | "createdAt" | "updatedAt">) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const session: DendriteSession = {
    id,
    ...payload,
    createdAt: now,
    updatedAt: now,
  };

  await kv.set(keyOf(id), session, { ex: TTL_SECONDS });
  return session;
}

export async function getSession(id: string): Promise<DendriteSession | null> {
  const s = await kv.get<DendriteSession>(keyOf(id));
  return s ?? null;
}

export async function saveSession(
  id: string,
  patch: Partial<Omit<DendriteSession, "id" | "createdAt">>
): Promise<void> {
  const existing = await getSession(id);
  if (!existing) return;

  const next: DendriteSession = {
    ...existing,
    ...patch,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  await kv.set(keyOf(id), next, { ex: TTL_SECONDS });
}
