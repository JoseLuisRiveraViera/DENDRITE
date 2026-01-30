"use client";

import { useEffect, useRef } from "react";
import { useDendriteStore } from "@/store/dendrite";
import { updateSessionAction } from "@/app/actions/session";

export function SessionSync() {
  const sessionId = useDendriteStore((s) => s.sessionId);
  const graph = useDendriteStore((s) => s.graph);
  const chats = useDendriteStore((s) => s.chats);
  const completed = useDendriteStore((s) => s.completed);
  const quizzes = useDendriteStore((s) => s.quizzes);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!sessionId || !graph) return;

    if (timer.current) clearTimeout(timer.current);

    timer.current = setTimeout(async () => {
      await updateSessionAction({
        sessionId,
        patch: {
          graph,
          chats,
          completed,
          quizzes,
        },
      });
    }, 1200);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [sessionId, graph, chats, completed, quizzes]);

  return null;
}
