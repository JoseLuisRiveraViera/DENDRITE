export async function withRetry<T>(
  fn: () => Promise<T>,
  opts?: { tries?: number; baseDelayMs?: number }
): Promise<T> {
  const tries = opts?.tries ?? 4;
  const baseDelayMs = opts?.baseDelayMs ?? 350;

  let lastErr: unknown;
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastErr = err;

      // Heuristic: Gemini API often returns 429 for rate limit.
      const msg = String(err?.message ?? "");
      const is429 =
        msg.includes("429") ||
        msg.toLowerCase().includes("rate limit") ||
        msg.toLowerCase().includes("too many requests");

      if (!is429 || attempt === tries - 1) break;

      const jitter = Math.floor(Math.random() * 120);
      const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}
