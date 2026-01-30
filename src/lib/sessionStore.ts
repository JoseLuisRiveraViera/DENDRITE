import { z } from "zod";
import type { DendriteGraph, TutorMessage } from "@/store/dendrite";
import type { Quiz } from "@/lib/quizSchema";

export type DendriteSession = {
  id: string;
  graph: DendriteGraph;
  chats: Record<string, TutorMessage[]>;
  completed: Record<string, boolean>;
  quizzes: Record<string, Quiz | undefined>;
  updatedAt: string;
};

const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const keyOf = (id: string) => `dendrite:session:${id}`;

const SessionSchema: z.ZodType<DendriteSession> = z.object({
  id: z.string().min(1),
  graph: z.object({
    nodes: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        summary: z.string(),
        difficulty: z.enum(["beginner", "intermediate", "advanced"]),
        estimatedTime: z.string(),
        generated: z.boolean().optional(),
        reason: z.string().optional(),
      })
    ),
    edges: z.array(
      z.object({
        id: z.string(),
        source: z.string(),
        target: z.string(),
      })
    ),
  }),
  chats: z.record(z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string() }))),
  completed: z.record(z.boolean()),
  quizzes: z.record(z.any().optional()),
  updatedAt: z.string(),
});

function hasKV() {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

// in-memory fallback (dev)
const g = globalThis as any;
const mem: Map<string, DendriteSession> = g.__dendrite_sessions ?? (g.__dendrite_sessions = new Map());

function nowISO() {
  return new Date().toISOString();
}

function newId() {
  // Node 18+ / modern runtimes
  return globalThis.crypto?.randomUUID?.() ?? `s_${Math.random().toString(36).slice(2)}`;
}

async function kvClient() {
  // dynamic import to avoid @vercel/kv throwing when env missing
  const mod = await import("@vercel/kv");
  return mod.kv;
}

export async function createSession(payload: Omit<DendriteSession, "id" | "updatedAt">) {
  const id = newId();
  const session: DendriteSession = {
    id,
    ...payload,
    updatedAt: nowISO(),
  };

  if (!hasKV()) {
    mem.set(id, session);
    return id;
  }

  const kv = await kvClient();
  await kv.set(keyOf(id), session, { ex: TTL_SECONDS });
  return id;
}

export async function getSession(id: string): Promise<DendriteSession | null> {
  if (!id) return null;

  if (!hasKV()) {
    return mem.get(id) ?? null;
  }

  const kv = await kvClient();
  const raw = await kv.get(keyOf(id));
  if (!raw) return null;

  const parsed = SessionSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export async function updateSession(
  id: string,
  patch: Partial<Omit<DendriteSession, "id">>
): Promise<boolean> {
  if (!id) return false;

  if (!hasKV()) {
    const cur = mem.get(id);
    if (!cur) return false;
    const next: DendriteSession = {
      ...cur,
      ...patch,
      updatedAt: nowISO(),
    };
    mem.set(id, next);
    return true;
  }

  const kv = await kvClient();
  const cur = await kv.get(keyOf(id));
  if (!cur) return false;

  const parsed = SessionSchema.safeParse(cur);
  if (!parsed.success) return false;

  const next: DendriteSession = {
    ...parsed.data,
    ...patch,
    updatedAt: nowISO(),
  };

  await kv.set(keyOf(id), next, { ex: TTL_SECONDS });
  return true;
}
