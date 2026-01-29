export function mapGeminiError(err: unknown): string {
  const msg = String((err as any)?.message ?? err ?? "");
  const lower = msg.toLowerCase();

  // Errores típicos de sobrecarga / disponibilidad
  if (
    lower.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("overloaded") ||
    lower.includes("service unavailable")
  ) {
    return "Gemini is temporarily overloaded. Please try again in a few seconds.";
  }

  // Rate limit / cuotas
  if (
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    lower.includes("resource exhausted")
  ) {
    return "Rate limit reached. Please wait a moment and try again.";
  }

  // Timeouts / red
  if (lower.includes("timeout") || lower.includes("deadline") || lower.includes("etimedout")) {
    return "Request timed out. Please try again.";
  }

  // API Key / permisos
  if (
    lower.includes("401") ||
    lower.includes("unauth") ||
    lower.includes("permission") ||
    lower.includes("api key") ||
    lower.includes("forbidden") ||
    lower.includes("403")
  ) {
    return "Authentication/permission error. Check your GEMINI_API_KEY and project access.";
  }

  // Errores de JSON / parsing
  if (lower.includes("json") || lower.includes("parse")) {
    return "The model returned invalid JSON. Try again (or reduce inputs).";
  }

  // Fallback
  return msg || "Unknown error.";
}
