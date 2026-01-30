"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

import { generateGraphAction } from "@/app/actions/graph";
import { createSessionAction } from "@/app/actions/session";
import { useDendriteStore } from "@/store/dendrite";
import { saveSnapshot } from "@/lib/graphHistory";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

export function ChaosBucketDialog() {
  const router = useRouter();

  const setGraph = useDendriteStore((s) => s.setGraph);
  const setStatus = useDendriteStore((s) => s.setStatus);
  const setError = useDendriteStore((s) => s.setError);
  const setSessionId = useDendriteStore((s) => s.setSessionId);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [links, setLinks] = useState("");
  const [isPending, startTransition] = useTransition();

  const onGenerate = () => {
    const fd = new FormData();
    fd.set("notes", notes);
    fd.set("links", links);

    const files = fileRef.current?.files ? Array.from(fileRef.current.files) : [];
    for (const f of files) fd.append("files", f);

    setError(null);
    setStatus("loading");

    startTransition(async () => {
      const res = await generateGraphAction(fd);

      if (!res.ok) {
        setError(res.error);
        setStatus("error");
        toast.error(res.error);
        return;
      }

      // ✅ FIX: TS dice que res.graph puede ser undefined
      if (!res.graph) {
        const msg = "Graph generation succeeded but returned no graph.";
        setError(msg);
        setStatus("error");
        toast.error(msg);
        return;
      }

      const graph = res.graph;

      // 1) Guardar graph en store (setGraph pone status ready internamente)
      setGraph(graph);

      // ✅ 1.1) Time Travel: guardar snapshot local
      saveSnapshot(graph);

      toast.success("Graph generated.");

      // 2) Crear sesión shareable (KV/Redis)
      const sres = await createSessionAction({ graph });

      if (sres.ok) {
        setSessionId(sres.sessionId);
        router.replace(`/dashboard?s=${encodeURIComponent(sres.sessionId)}`);
      } else {
        toast.message("Share link unavailable", { description: sres.error });
      }

      // 3) Cerrar modal
      setOpen(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Open Chaos Bucket</Button>
      </DialogTrigger>

      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Chaos Bucket</DialogTitle>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="grid gap-2">
            <label className="text-sm font-medium">Upload files (PDF recommended)</label>
            <Input ref={fileRef} type="file" multiple accept=".pdf,.txt,.md" />
            <p className="text-xs text-muted-foreground">
              Tip: Keep PDFs under ~12MB for now (MVP bandwidth-safe).
            </p>
          </div>

          <Separator />

          <div className="grid gap-2">
            <label className="text-sm font-medium">Notes</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste raw notes, slides text, bullet points..."
              className="min-h-[120px]"
              disabled={isPending}
            />
          </div>

          <div className="grid gap-2">
            <label className="text-sm font-medium">Links (one per line)</label>
            <Textarea
              value={links}
              onChange={(e) => setLinks(e.target.value)}
              placeholder={`https://example.com/article\nhttps://www.youtube.com/watch?v=...`}
              className="min-h-[90px]"
              disabled={isPending}
            />
            <p className="text-xs text-muted-foreground">
              Web links are grounded via URL Context. YouTube links are ingested as video input.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button onClick={onGenerate} disabled={isPending}>
              {isPending ? "Generating..." : "Generate Skill Tree"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
