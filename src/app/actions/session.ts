"use server";

import { z } from "zod";
import type { DendriteGraph, TutorMessage } from "@/store/dendrite";
import type { Quiz } from "@/lib/quizSchema";
import { createSession, updateSession, type DendriteSession } from "@/lib/sessionStore";

const CreateSchema = z.object({
  graph: z.any(),
  chats: z.record(z.any()).optional(),
  completed: z.record(z.boolean()).optional(),
  quizzes: z.record(z.any()).optional(),
});

export async function createSessionAction(input: {
  graph: DendriteGraph;
  chats?: Record<string, TutorMessage[]>;
  completed?: Record<string, boolean>;
  quizzes?: Record<string, Quiz | undefined>;
}) {
  try {
    const parsed = CreateSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false as const, error: "Invalid payload for createSession." };
    }

    const id = await createSession({
      graph: input.graph,
      chats: input.chats ?? {},
      completed: input.completed ?? {},
      quizzes: input.quizzes ?? {},
    });

    return { ok: true as const, sessionId: id };
  } catch (e: any) {
    return { ok: false as const, error: e?.message ?? "Failed to create session." };
  }
}

export async function updateSessionAction(input: {
  sessionId: string;
  patch: Partial<Omit<DendriteSession, "id">>;
}) {
  try {
    const ok = await updateSession(input.sessionId, input.patch);
    return ok
      ? { ok: true as const }
      : { ok: false as const, error: "Session not found (or invalid)." };
  } catch (e: any) {
    return { ok: false as const, error: e?.message ?? "Failed to update session." };
  }
}
