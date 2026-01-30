"use client";

import { useEffect, useMemo, useState } from "react";
import { useDendriteStore } from "@/store/dendrite";
import {
  listSnapshots,
  deleteSnapshot,
  clearSnapshots,
  diffGraphs,
  type GraphSnapshot,
} from "@/lib/graphHistory";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

import { cn } from "@/lib/utils";
import { Trash2, History, RotateCcw, Check, ChevronsUpDown } from "lucide-react";

function fmt(ts: number) {
  return new Date(ts).toLocaleString();
}

function SnapshotCombobox(props: {
  snaps: GraphSnapshot[];
  value: string;
  onValueChange: (id: string) => void;
  placeholder: string;
}) {
  const { snaps, value, onValueChange, placeholder } = props;

  const [open, setOpen] = useState(false);

  const selected = useMemo(() => snaps.find((s) => s.id === value) ?? null, [snaps, value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full min-w-0 justify-between"
        >
          <span className="truncate">
            {selected ? selected.label : placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search snapshots..." />
          <CommandList>
            <CommandEmpty>No snapshots found.</CommandEmpty>

            <CommandGroup>
              {snaps.map((s) => {
                const isSelected = s.id === value;

                // value para búsqueda: label + fecha + counts
                const searchValue = `${s.label} ${fmt(s.createdAt)} ${s.nodes} ${s.edges}`;

                return (
                  <CommandItem
                    key={s.id}
                    value={searchValue}
                    onSelect={() => {
                      onValueChange(s.id);
                      setOpen(false);
                    }}
                    className="gap-2"
                  >
                    <Check className={cn("h-4 w-4", isSelected ? "opacity-100" : "opacity-0")} />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{s.label}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {fmt(s.createdAt)} • {s.nodes}n/{s.edges}e
                      </div>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function GraphTimeTravelDialog() {
  const setGraph = useDendriteStore((s) => s.setGraph);

  const [open, setOpen] = useState(false);
  const [snapA, setSnapA] = useState<string>("");
  const [snapB, setSnapB] = useState<string>("");

  const [snaps, setSnaps] = useState<GraphSnapshot[]>([]);

  const refresh = () => setSnaps(listSnapshots());

  useEffect(() => {
    if (!open) return;
    refresh();
  }, [open]);

  const a = useMemo(() => snaps.find((s) => s.id === snapA) ?? null, [snaps, snapA]);
  const b = useMemo(() => snaps.find((s) => s.id === snapB) ?? null, [snaps, snapB]);

  const diff = useMemo(() => {
    if (!a || !b) return null;
    return diffGraphs(a.graph, b.graph);
  }, [a, b]);

  // Defaults al abrir
  useEffect(() => {
    if (!open) return;
    if (!snaps.length) return;

    const latest = snaps[0];
    const prev = snaps[1] ?? snaps[0];

    setSnapA((v) => v || prev.id);
    setSnapB((v) => v || latest.id);
  }, [open, snaps]);

  const restore = (s: GraphSnapshot) => {
    setGraph(s.graph);
    setOpen(false);
  };

  const onClearAll = () => {
    clearSnapshots();
    setSnaps([]);
    setSnapA("");
    setSnapB("");
  };

  const onDelete = (id: string) => {
    deleteSnapshot(id);
    const next = snaps.filter((s) => s.id !== id);
    setSnaps(next);
    setSnapA((v) => (v === id ? "" : v));
    setSnapB((v) => (v === id ? "" : v));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" className="gap-2">
          <History className="h-4 w-4" />
          History
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Graph Time Travel</DialogTitle>
        </DialogHeader>

        {snaps.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            No snapshots yet. Generate a graph to create the first snapshot.
          </div>
        ) : (
          <div className="grid gap-4 overflow-hidden">
            {/* Selectors */}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="grid gap-2 min-w-0">
                <div className="text-xs text-muted-foreground">Snapshot A (before)</div>
                <SnapshotCombobox
                  snaps={snaps}
                  value={snapA}
                  onValueChange={setSnapA}
                  placeholder="Choose snapshot A"
                />
                {a ? (
                  <div className="text-xs text-muted-foreground truncate">
                    {fmt(a.createdAt)} • {a.nodes} nodes • {a.edges} edges
                  </div>
                ) : null}
              </div>

              <div className="grid gap-2 min-w-0">
                <div className="text-xs text-muted-foreground">Snapshot B (after)</div>
                <SnapshotCombobox
                  snaps={snaps}
                  value={snapB}
                  onValueChange={setSnapB}
                  placeholder="Choose snapshot B"
                />
                {b ? (
                  <div className="text-xs text-muted-foreground truncate">
                    {fmt(b.createdAt)} • {b.nodes} nodes • {b.edges} edges
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                {a ? (
                  <Button variant="outline" className="gap-2" onClick={() => restore(a)}>
                    <RotateCcw className="h-4 w-4" />
                    Restore A
                  </Button>
                ) : null}
                {b ? (
                  <Button className="gap-2" onClick={() => restore(b)}>
                    <RotateCcw className="h-4 w-4" />
                    Restore B
                  </Button>
                ) : null}
              </div>

              <Button variant="destructive" className="gap-2" onClick={onClearAll}>
                <Trash2 className="h-4 w-4" />
                Clear all
              </Button>
            </div>

            <Separator />

            {/* Scrollable content */}
            <ScrollArea className="h-[52vh] rounded-lg border">
              <div className="p-3 grid gap-4">
                {!diff ? (
                  <div className="text-sm text-muted-foreground">Pick two snapshots to see a diff.</div>
                ) : (
                  <div className="grid gap-3">
                    <div className="text-sm font-medium">Diff Summary</div>

                    <div className="grid gap-2 text-sm md:grid-cols-2">
                      <div className="rounded-lg border p-3">
                        <div className="font-medium">Nodes</div>
                        <div className="mt-1 text-sm text-muted-foreground">
                          +{diff.nodes.added.length} added • -{diff.nodes.removed.length} removed •{" "}
                          {diff.nodes.changed.length} changed
                        </div>
                      </div>
                      <div className="rounded-lg border p-3">
                        <div className="font-medium">Edges</div>
                        <div className="mt-1 text-sm text-muted-foreground">
                          +{diff.edges.added.length} added • -{diff.edges.removed.length} removed
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-3">
                      <div>
                        <div className="text-sm font-medium">Added nodes</div>
                        <div className="mt-1 text-xs text-muted-foreground break-words">
                          {diff.nodes.added.length ? diff.nodes.added.join(", ") : "None"}
                        </div>
                      </div>

                      <div>
                        <div className="text-sm font-medium">Removed nodes</div>
                        <div className="mt-1 text-xs text-muted-foreground break-words">
                          {diff.nodes.removed.length ? diff.nodes.removed.join(", ") : "None"}
                        </div>
                      </div>

                      <div>
                        <div className="text-sm font-medium">Changed nodes</div>
                        {diff.nodes.changed.length ? (
                          <div className="mt-2 grid gap-2">
                            {diff.nodes.changed.slice(0, 50).map((c) => (
                              <div key={c.id} className="rounded-md border p-2">
                                <div className="text-sm font-semibold truncate">
                                  {c.after.title ?? c.id}{" "}
                                  <span className="text-xs font-normal text-muted-foreground">
                                    ({c.id})
                                  </span>
                                </div>
                                <div className="mt-1 text-xs text-muted-foreground">
                                  changed: {c.changes.join(", ")}
                                </div>
                              </div>
                            ))}
                            {diff.nodes.changed.length > 50 ? (
                              <div className="text-xs text-muted-foreground">Showing first 50…</div>
                            ) : null}
                          </div>
                        ) : (
                          <div className="mt-1 text-xs text-muted-foreground">None</div>
                        )}
                      </div>

                      <Separator />

                      <div>
                        <div className="text-sm font-medium">Edges added</div>
                        <div className="mt-1 text-xs text-muted-foreground break-words">
                          {diff.edges.added.length ? diff.edges.added.slice(0, 60).join(", ") : "None"}
                        </div>
                      </div>

                      <div>
                        <div className="text-sm font-medium">Edges removed</div>
                        <div className="mt-1 text-xs text-muted-foreground break-words">
                          {diff.edges.removed.length ? diff.edges.removed.slice(0, 60).join(", ") : "None"}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <Separator />

                <div className="grid gap-2">
                  <div className="text-sm font-medium">Manage snapshots</div>
                  <div className="grid gap-2">
                    {snaps.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-3 rounded-md border p-2"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{s.label}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {fmt(s.createdAt)} • {s.nodes}n/{s.edges}e
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="gap-2 shrink-0"
                          onClick={() => onDelete(s.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ScrollArea>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
