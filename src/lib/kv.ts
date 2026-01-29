import "server-only";
import { createClient, kv as defaultKv } from "@vercel/kv";

function makeKv() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    return createClient({ url, token });
  }

  // Fallback: usará KV_REST_API_URL/TOKEN si existen
  return defaultKv;
}

export const kv = makeKv();
