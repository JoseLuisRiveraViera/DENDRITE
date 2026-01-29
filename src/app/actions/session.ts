"use server";

import type { DendriteGraph, TutorMessage } from "@/types/dendrite";
import type { Quiz } from "@/lib/quizSchema";
import { createSession, getSession, saveSession } from "@/lib/sessionStore";
import { mapGeminiError } from "@/lib/geminiErrors";

export async function createSessionAction(args: { graph: DendriteGraph }) {
  try {
    const session = await createSession({
      graph: args.graph,
      chats: {},
      completed: {},
      quizzes: {},
    });
    return { ok: true as const, sessionId: session.id };
  } catch (err: any) {
    return { ok: false as const, error: mapGeminiError(err) };
  }
}

export async function loadSessionAction(sessionId: string) {
  try {
    const session = await getSession(sessionId);
    if (!session) return { ok: false as const, error: "Session not found." };
    return { ok: true as const, session };
  } catch (err: any) {
    return { ok: false as const, error: mapGeminiError(err) };
  }
}

export async function saveSessionAction(args: {
  sessionId: string;
  graph: DendriteGraph;
  chats: Record<string, TutorMessage[]>;
  completed: Record<string, boolean>;
  quizzes: Record<string, Quiz | undefined>;
}) {
  try {
    await saveSession(args.sessionId, {
      graph: args.graph,
      chats: args.chats,
      completed: args.completed,
      quizzes: args.quizzes,
    });
    return { ok: true as const };
  } catch (err: any) {
    return { ok: false as const, error: mapGeminiError(err) };
  }
}
