import { z } from "zod";

export const QuizQuestionSchema = z.object({
  id: z.string().min(1),
  question: z.string().min(1),
  choices: z.array(z.string().min(1)).min(2).max(6),
  answerIndex: z.number().int().min(0).max(10),
  explanation: z.string().min(1),
});

export const QuizSchema = z.object({
  title: z.string().min(1),
  questions: z.array(QuizQuestionSchema).min(3).max(8),
});

export type Quiz = z.infer<typeof QuizSchema>;
