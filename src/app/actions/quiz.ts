"use server";

import { zodToJsonSchema } from "zod-to-json-schema";
import { QuizSchema } from "@/lib/quizSchema";
import type { Quiz } from "@/lib/quizSchema";
import type { DendriteNode, TutorMessage } from "@/types/dendrite";
import { getGeminiClient, getModelId } from "@/lib/gemini";
import { withRetry } from "@/lib/retry";
import { mapGeminiError } from "@/lib/geminiErrors";

type QuizResult =
  | { ok: true; quiz: Quiz }
  | { ok: false; error: string };

export async function generateQuizAction(args: {
  node: DendriteNode;
  messages: TutorMessage[];
}): Promise<QuizResult> {
  const node = args.node;

  if (!node?.title || !node?.summary) {
    return { ok: false, error: "Missing node context." };
  }

  const ai = getGeminiClient();
  const model = getModelId();

  const system = [
    "You are Dendrite Quiz Generator.",
    "Create a short multiple-choice quiz to assess understanding of the selected concept.",
    "Rules:",
    "- Return JSON only matching the provided schema.",
    "- 3 to 6 questions.",
    "- Choices must be plausible; only one correct answer.",
    "- Explanations must be short and helpful.",
    "- Keep difficulty aligned with the node difficulty.",
    "",
    `Node Title: ${node.title}`,
    `Node Summary: ${node.summary}`,
    `Node Difficulty: ${node.difficulty}`,
    `Estimated Time: ${node.estimatedTime}`,
    node.generated ? `Ghost Node Reason: ${node.reason ?? ""}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const contents = [{ text: system }];

  try {
    const response = await withRetry(() =>
      ai.models.generateContent({
        model,
        contents,
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: zodToJsonSchema(QuizSchema as any) as any,
        },
      })
    );

    const raw = response.text ?? "";
    if (!raw.trim()) return { ok: false, error: "Empty response from model." };

    const json = JSON.parse(raw);
    const parsed = QuizSchema.parse(json);

    // clamp answerIndex within range
    const quiz: Quiz = {
      ...parsed,
      questions: parsed.questions.map((q) => ({
        ...q,
        answerIndex: Math.min(Math.max(q.answerIndex, 0), q.choices.length - 1),
      })),
    };

    return { ok: true, quiz };
  } catch (err: any) {
    return { ok: false, error: mapGeminiError(err) };
  }
}
