import "server-only";
import { GoogleGenAI } from "@google/genai";

export const runtime = "nodejs";

export function getGeminiClient() {
  // SDK supports env var GEMINI_API_KEY automatically if not provided,
  // but we keep it explicit to avoid surprises.
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY");
  return new GoogleGenAI({ apiKey });
}

export function getModelId() {
  return process.env.DENDRITE_MODEL || "gemini-3-flash-preview";
}
