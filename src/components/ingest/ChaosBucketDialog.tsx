"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { generateGraphAction } from "@/app/actions/graph";
import { useDendriteStore } from "@/store/dendrite";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

export function ChaosBucketDialog() {
  const setGraph = useDendriteStore((s) => s.setGraph);
  const setStatus = useDendriteStore((s) => s.setStatus);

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

    setStatus("loading");
    startTransition(async () => {
      const res = await generateGraphAction(fd);
      if (!res.ok) {
        setStatus("error", res.error);
        toast.error(res.error);
        return;
      }
      setGraph(res.graph);
      toast.success("Graph generated.");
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
            />
          </div>

          <div className="grid gap-2">
            <label className="text-sm font-medium">Links (one per line)</label>
            <Textarea
              value={links}
              onChange={(e) => setLinks(e.target.value)}
              placeholder={`https://example.com/article\nhttps://www.youtube.com/watch?v=...`}
              className="min-h-[90px]"
            />
            <p className="text-xs text-muted-foreground">
              Web links are grounded via URL Context. YouTube links are ingested as video input.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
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
