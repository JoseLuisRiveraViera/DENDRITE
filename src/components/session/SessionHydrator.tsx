"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useDendriteStore } from "@/store/dendrite";
import type { DendriteSession } from "@/lib/sessionStore";

export function SessionHydrator(props: { requestedId?: string; session: DendriteSession | null }) {
  const resetAll = useDendriteStore((s) => s.resetAll);
  const hydrateFromSession = useDendriteStore((s) => s.hydrateFromSession);

  useEffect(() => {
    if (props.requestedId && !props.session) {
      toast.error("Session not found.");
      return;
    }
    if (props.session) {
      resetAll();
      hydrateFromSession(props.session);
      toast.success("Session loaded.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.requestedId, props.session?.id]);

  return null;
}
