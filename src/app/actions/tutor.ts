"use server";

import { getGeminiClient, getModelId } from "@/lib/gemini";
import { withRetry } from "@/lib/retry";
import type { DendriteNode, TutorMessage } from "@/types/dendrite";
import { mapGeminiError } from "@/lib/geminiErrors";

type TutorResult =
  | { ok: true; text: string }
  | { ok: false; error: string };

export async function tutorAction(args: {
  node: DendriteNode;
  messages: TutorMessage[];
  input: string;
}): Promise<TutorResult> {
  const { node, messages, input } = args;

  if (!node?.title || !input?.trim()) {
    return { ok: false, error: "Missing node or input." };
  }

  const ai = getGeminiClient();
  const model = getModelId();

  const system = [
    "You are Dendrite Tutor: a Socratic, supportive instructor.",
    "Goal: help the learner deeply understand the selected concept.",
    "Rules:",
    "- Ask short guiding questions.",
    "- Do NOT dump long lectures unless the user asks.",
    "- Use the node summary as truth baseline; if missing info, say what assumption you’re making.",
    "- End most replies with a question to check understanding.",
    "- Keep answers concise and practical.",
    "",
    `Selected Node: ${node.title}`,
    `Summary: ${node.summary}`,
    `Difficulty: ${node.difficulty}`,
    `Estimated Time: ${node.estimatedTime}`,
    `Ghost Node (generated): ${node.generated ? "yes" : "no"}`,
  ].join("\n");

  const transcript = (messages ?? [])
    .slice(-12)
    .map((m) => `${m.role.toUpperCase()}: ${m.text}`)
    .join("\n");

  const prompt = [
    system,
    transcript ? `Conversation so far:\n${transcript}` : "",
    `USER: ${input.trim()}`,
    "ASSISTANT:",
  ]
    .filter(Boolean)
    .join("\n\n");

    try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents: [{ text: prompt }],
      })
    );

    const text = response.text ?? "";
    if (!text.trim()) return { ok: false, error: "Empty response from model." };

    return { ok: true, text };
  } catch (err: any) {
    return { ok: false, error: mapGeminiError(err) };
  }

}
