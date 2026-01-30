"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Clapperboard,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";

import type { DendriteGraph } from "@/store/dendrite";
import { useDendriteStore } from "@/store/dendrite";
import { listSnapshots, type GraphSnapshot } from "@/lib/graphHistory";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function fmt(ts: number) {
  return new Date(ts).toLocaleString();
}

const SPEEDS: Array<{ label: string; ms: number }> = [
  { label: "0.5x (slow)", ms: 1400 },
  { label: "1x (normal)", ms: 900 },
  { label: "1.5x", ms: 650 },
  { label: "2x (fast)", ms: 420 },
];

export function GraphPlaybackDialog() {
  const setGraph = useDendriteStore((s) => s.setGraph);
  const setPlayback = useDendriteStore((s) => s.setPlayback);

  const [open, setOpen] = useState(false);

  const [snaps, setSnaps] = useState<GraphSnapshot[]>([]);
  const [hasSnapshots, setHasSnapshots] = useState(() => listSnapshots().length > 0);

  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState<number>(SPEEDS[1].ms); // normal
  const [applied, setApplied] = useState(false);

  const liveRef = useRef<DendriteGraph | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevOpenRef = useRef(false);

  const refresh = () => {
    const s = listSnapshots();
    setSnaps(s);
    setHasSnapshots(s.length > 0);
  };

  const ordered = useMemo(() => {
    // oldest -> newest
    return [...snaps].sort((a, b) => a.createdAt - b.createdAt);
  }, [snaps]);

  const currentSnap = ordered[idx] ?? null;

  const stop = () => {
    setPlaying(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  // Open/Close lifecycle (sin loops)
  useEffect(() => {
    // opening
    if (open && !prevOpenRef.current) {
      prevOpenRef.current = true;

      setApplied(false);
      setPlaying(false);
      refresh();
      setIdx(0);

      // captura “live graph” al abrir (NO subscribirse)
      liveRef.current = useDendriteStore.getState().graph ?? null;

      // suspende sync mientras playback esté abierto
      setPlayback(true);
      return;
    }

    // closing
    if (!open && prevOpenRef.current) {
      prevOpenRef.current = false;

      stop();
      setPlayback(false);

      // si NO aplicó, revertimos al live graph
      if (!applied && liveRef.current) {
        setGraph(liveRef.current);
      }

      return;
    }
  }, [open, applied, setGraph, setPlayback]);

  // Mantener idx en rango cuando cambian snapshots
  useEffect(() => {
    if (!open) return;
    if (!ordered.length) return;
    if (idx >= ordered.length) setIdx(ordered.length - 1);
  }, [open, ordered.length, idx]);

  // Cada vez que cambia idx (scrub o play), renderiza ese snapshot
  useEffect(() => {
    if (!open) return;
    if (!ordered.length) return;

    const snap = ordered[idx];
    if (!snap) return;

    setGraph(snap.graph);
  }, [open, idx, ordered, setGraph]);

  // Playback loop
  useEffect(() => {
    if (!open) return;
    if (!playing) return;
    if (!ordered.length) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      setIdx((prev) => {
        const next = prev + 1;
        if (next >= ordered.length) {
          setPlaying(false);
          toast.success("Playback finished.");
          return prev;
        }
        return next;
      });
    }, speedMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [open, playing, ordered.length, speedMs]);

  const stepBack = () => {
    stop();
    setIdx((v) => Math.max(0, v - 1));
  };

  const stepForward = () => {
    stop();
    setIdx((v) => Math.min(ordered.length - 1, v + 1));
  };

  const applyCurrentFrame = () => {
    // mantiene el snapshot actual como el “estado real”
    setApplied(true);
    stop();
    setPlayback(false);
    toast.success("Applied current frame.");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" className="gap-2" disabled={!hasSnapshots}>
          <Clapperboard className="h-4 w-4" />
          Playback
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Graph Evolution Playback</DialogTitle>
        </DialogHeader>

        {ordered.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            No snapshots found. Generate a graph first to create history.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-[280px_1fr]">
            {/* LEFT: timeline */}
            <div className="rounded-lg border">
              <div className="flex items-center justify-between gap-2 p-3">
                <div className="text-sm font-medium">Timeline</div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    refresh();
                    toast.message("Refreshed");
                  }}
                  title="Refresh"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
              <Separator />
              <ScrollArea className="h-[360px]">
                <div className="p-2 grid gap-2">
                  {ordered.map((s, i) => {
                    const active = i === idx;
                    return (
                      <button
                        key={s.id}
                        className={[
                          "w-full text-left rounded-md border px-3 py-2 transition",
                          active ? "border-primary bg-primary/5" : "hover:bg-muted",
                        ].join(" ")}
                        onClick={() => {
                          stop();
                          setIdx(i);
                        }}
                      >
                        <div className="text-sm font-medium truncate">{s.label}</div>
                        <div className="text-xs text-muted-foreground">
                          {fmt(s.createdAt)} • {s.nodes}n/{s.edges}e
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>

            {/* RIGHT: controls + metadata */}
            <div className="grid gap-3">
              <div className="rounded-lg border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{currentSnap?.label ?? "—"}</div>
                    <div className="text-xs text-muted-foreground">
                      Frame {idx + 1} / {ordered.length} •{" "}
                      {currentSnap ? fmt(currentSnap.createdAt) : ""}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button size="icon" variant="outline" onClick={stepBack} disabled={idx === 0}>
                      <SkipBack className="h-4 w-4" />
                    </Button>

                    <Button
                      size="icon"
                      onClick={() => {
                        if (playing) stop();
                        else setPlaying(true);
                      }}
                    >
                      {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>

                    <Button
                      size="icon"
                      variant="outline"
                      onClick={stepForward}
                      disabled={idx >= ordered.length - 1}
                    >
                      <SkipForward className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="mt-3 grid gap-2">
                  <div className="text-xs text-muted-foreground">Speed</div>
                  <Select
                    value={String(speedMs)}
                    onValueChange={(v) => {
                      stop();
                      setSpeedMs(Number(v));
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose speed" />
                    </SelectTrigger>
                    <SelectContent>
                      {SPEEDS.map((s) => (
                        <SelectItem key={s.ms} value={String(s.ms)}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="rounded-lg border p-3">
                <div className="text-sm font-medium">Actions</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button
                    className="gap-2"
                    onClick={applyCurrentFrame}
                    disabled={!currentSnap}
                    title="Keep this snapshot as your current graph"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Apply current frame
                  </Button>

                  <Button variant="secondary" onClick={() => setOpen(false)}>
                    Close (revert)
                  </Button>
                </div>

                <div className="mt-2 text-xs text-muted-foreground">
                  While this dialog is open, session syncing is paused.
                  Closing will revert to your live graph unless you “Apply current frame”.
                </div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
