"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useDendriteStore } from "@/store/dendrite";
import { createSessionAction } from "@/app/actions/session";

export function ShareSessionButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const sessionId = useDendriteStore((s) => s.sessionId);
  const setSessionId = useDendriteStore((s) => s.setSessionId);
  const graph = useDendriteStore((s) => s.graph);

  const handleCopy = async (id: string) => {
    const url = `${window.location.origin}/dashboard?s=${encodeURIComponent(id)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Share link copied.");
    } catch {
      toast.message("Copy this link:", { description: url });
    }
  };

  return (
    <Button
      variant="outline"
      disabled={!graph || isPending}
      onClick={() => {
        if (!graph) {
          toast.message("Nothing to share", { description: "Generate a skill tree first." });
          return;
        }

        // If session already exists -> copy link
        if (sessionId) {
          handleCopy(sessionId);
          return;
        }

        // Otherwise create session now
        startTransition(async () => {
          const res = await createSessionAction({ graph });
          if (!res.ok) {
            toast.error(res.error || "Failed to create share session.");
            toast.message("Tip", {
              description:
                "Sharing needs Redis env vars (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN).",
            });
            return;
          }

          setSessionId(res.sessionId);
          router.replace(`/dashboard?s=${encodeURIComponent(res.sessionId)}`);
          await handleCopy(res.sessionId);
        });
      }}
    >
      {isPending ? "Sharing..." : "Share"}
    </Button>
  );
}
