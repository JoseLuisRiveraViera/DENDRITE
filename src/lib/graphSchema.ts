import { z } from "zod";

export const DifficultySchema = z.enum(["beginner", "intermediate", "advanced"]);

export const DendriteGraphSchema = z.object({
  nodes: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        summary: z.string().min(1),
        difficulty: DifficultySchema,
        estimatedTime: z.string().min(1),
        generated: z.boolean().optional().default(false),
        // ✅ NEW: only required/used when generated=true (ghost nodes)
        reason: z.string().optional(),
      })
    )
    .min(1),
  edges: z.array(
    z.object({
      id: z.string().min(1),
      source: z.string().min(1),
      target: z.string().min(1),
    })
  ),
});

export type DendriteGraphParsed = z.infer<typeof DendriteGraphSchema>;
