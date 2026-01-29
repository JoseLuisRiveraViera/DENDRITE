"use server";

import { zodToJsonSchema } from "zod-to-json-schema";
import { getGeminiClient, getModelId } from "@/lib/gemini";
import { withRetry } from "@/lib/retry";
import { DendriteGraphSchema } from "@/lib/graphSchema";
import { mapGeminiError } from "@/lib/geminiErrors";

function uniqId(prefix: string, i: number) {
  return `${prefix}-${i}-${Math.random().toString(16).slice(2, 8)}`;
}

function sanitizeGraph(input: unknown) {
  const parsed = DendriteGraphSchema.parse(input);

  // Ensure unique node ids
  const seen = new Set<string>();
  const nodes = parsed.nodes.map((n, i) => {
    let id = n.id.trim();
    if (!id) id = uniqId("node", i);
    while (seen.has(id)) id = `${id}-${i}`;
    seen.add(id);
    return { ...n, id };
  });

  const nodeIds = new Set(nodes.map((n) => n.id));

  // Drop edges pointing to missing nodes; ensure edge ids
  const edges = parsed.edges
    .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target) && e.source !== e.target)
    .map((e, i) => ({ ...e, id: e.id?.trim() ? e.id : uniqId("edge", i) }));

  return { nodes, edges };
}

function extractUrls(raw: string) {
  const lines = raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const urls = lines.filter((s) => /^https?:\/\/\S+$/i.test(s));
  const youtube = urls.find((u) => u.includes("youtube.com/watch") || u.includes("youtu.be/"));
  const web = urls.filter((u) => u !== youtube);
  return { youtube, web };
}

export async function generateGraphAction(formData: FormData) {
  const notes = String(formData.get("notes") ?? "").trim();
  const links = String(formData.get("links") ?? "").trim();
  const files = formData.getAll("files") as File[];

  if (!notes && !links && (!files || files.length === 0)) {
    return { ok: false as const, error: "Add notes, links, or at least one file." };
  }

  // Collect URLs: YouTube handled as video input; other URLs via URL Context tool
  const { youtube, web } = extractUrls(links);

  const ai = getGeminiClient();
  const model = getModelId();

  // Build multimodal contents array (SDK accepts items like {text}, {inlineData}, {fileData})
  const contents: any[] = [];

  // YouTube as fileData (video understanding supports YouTube URLs)
  if (youtube) {
    contents.push({ fileData: { fileUri: youtube } });
  }

  // PDFs inline
  const maxFiles = 6;
  const pickedFiles = (files || []).slice(0, maxFiles);

  let appendedText = "";
  for (const f of pickedFiles) {
    // Hard safety size cap for MVP (avoid huge base64 payloads)
    if (f.size > 12 * 1024 * 1024) {
      return { ok: false as const, error: `File too large: ${f.name} (max 12MB for now).` };
    }

    if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
      const buf = Buffer.from(await f.arrayBuffer());
      contents.push({
        inlineData: {
          mimeType: "application/pdf",
          data: buf.toString("base64"),
        },
      });
    } else {
      // Treat as plain text (notes)
      const txt = await f.text();
      appendedText += `\n\n--- FILE: ${f.name} ---\n${txt}\n`;
    }
  }

const system = [
  "You are Dendrite, a pedagogical architect.",
  "Analyze the provided resources and return a strictly valid JSON object with nodes and edges.",
  "Break down content into atomic concepts.",
  "Order logically via dependencies (edges go prerequisite -> dependent).",
  "Identify MISSING prerequisites not present in the resources and include them as nodes with generated=true.",
  "Each node must have: id, title, summary, difficulty (beginner|intermediate|advanced), estimatedTime (e.g. '15 min'), generated (boolean).",
  "If generated=true, also include a short 'reason' explaining WHY this prerequisite is needed and which concept depends on it.",
  "Return JSON ONLY. No markdown. No extra keys.",
].join("\n");


  const promptParts: string[] = [];
  promptParts.push(system);

  if (notes) promptParts.push(`NOTES:\n${notes}`);
  if (appendedText) promptParts.push(`UPLOADED TEXT FILES:\n${appendedText}`);

  if (web.length) {
    promptParts.push(
      `WEB LINKS (use these as grounding context):\n${web.map((u) => `- ${u}`).join("\n")}`
    );
  }

  promptParts.push(
    "Now produce the JSON graph. Use short, stable ids (kebab-case or snake_case).For ghost nodes (generated=true), 'reason' must be one sentence, concrete and specific."
  );

  contents.push({ text: promptParts.join("\n\n") });

 try {
  const response = await withRetry(() =>
    ai.models.generateContent({
      model,
      contents,
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: zodToJsonSchema(DendriteGraphSchema),
        tools: web.length ? [{ urlContext: {} }] : undefined,
      },
    })
  );

  const raw = response.text ?? "";
  if (!raw.trim()) throw new Error("Empty response from model.");

  const json = JSON.parse(raw);
  const graph = sanitizeGraph(json);

  return { ok: true as const, graph };
} catch (err: any) {
  return { ok: false, error: mapGeminiError(err) };
  }
}
