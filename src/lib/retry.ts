export async function withRetry<T>(
  fn: () => Promise<T>,
  opts?: { tries?: number; baseDelayMs?: number }
): Promise<T> {
  const tries = opts?.tries ?? 5;
  const baseDelayMs = opts?.baseDelayMs ?? 450;

  let lastErr: unknown;

  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastErr = err;

      const msg = String(err?.message ?? "");
      const payload = typeof err === "object" ? JSON.stringify(err) : "";

      const isRetryable =
        msg.includes("429") ||
        msg.includes("503") ||
        msg.toLowerCase().includes("unavailable") ||
        msg.toLowerCase().includes("overloaded") ||
        payload.toLowerCase().includes("unavailable") ||
        payload.toLowerCase().includes("overloaded");

      if (!isRetryable || attempt === tries - 1) break;

      const jitter = Math.floor(Math.random() * 150);
      const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
      await new Promise((r) => setTimeout(r, delay));
    }
  }

  throw lastErr;
}
