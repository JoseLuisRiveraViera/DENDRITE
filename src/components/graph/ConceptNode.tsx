"use client";

import type { NodeProps } from "reactflow";
import { Handle, Position } from "reactflow";
import { Button } from "@/components/ui/button";
import { RF_NODE_SIZE } from "@/lib/layout";

function clampStyle(lines: number) {
  return {
    display: "-webkit-box",
    WebkitLineClamp: lines,
    WebkitBoxOrient: "vertical" as const,
    overflow: "hidden",
  };
}

type HighlightKind = "missing" | "completed" | "target" | null;

export function ConceptNode({ id, data, selected }: NodeProps<any>) {
  const locked = Boolean(data?.locked);
  const completed = Boolean(data?.completed);
  const generated = Boolean(data?.generated);

  const highlight: HighlightKind = (data?.highlight ?? null) as HighlightKind;

  const highlightClasses =
    highlight === "missing"
      ? "border-primary/50 bg-primary/5 shadow-md"
      : highlight === "completed"
        ? "border-primary/25 bg-primary/3"
        : highlight === "target"
          ? "border-destructive/50 bg-destructive/5 shadow-md"
          : "";

  const accentBar =
    highlight === "missing"
      ? "bg-primary"
      : highlight === "completed"
        ? "bg-primary/50"
        : highlight === "target"
          ? "bg-destructive"
          : "";

  return (
    <div
      className={[
        "relative rounded-xl border bg-background p-3 shadow-sm",
        "flex flex-col gap-2",
        "transition-colors duration-200",
        highlightClasses,
        locked ? "opacity-55" : "",
        selected ? "ring-2 ring-primary" : "",
      ].join(" ")}
      style={{
        width: RF_NODE_SIZE.width,
        height: RF_NODE_SIZE.height,
        overflow: "hidden",
      }}
    >
      {/* Accent bar (solo cuando hay highlight) */}
      {accentBar ? (
        <div className={["absolute left-0 top-0 h-1 w-full", accentBar].join(" ")} />
      ) : null}

      {/* ReactFlow handles */}
      <Handle type="target" position={Position.Left} className="!bg-muted-foreground/40" />
      <Handle type="source" position={Position.Right} className="!bg-muted-foreground/40" />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold leading-tight" style={clampStyle(2)}>
            {data?.title ?? id}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1 text-[10px]">
          <span className="rounded-full border px-2 py-0.5">{data?.difficulty ?? "beginner"}</span>
          <span className="text-muted-foreground">{data?.estimatedTime ?? ""}</span>
        </div>
      </div>

      <div className="text-xs text-muted-foreground" style={clampStyle(generated ? 2 : 3)}>
        {data?.summary ?? ""}
      </div>

      {generated ? (
        <div className="text-[11px] text-muted-foreground" style={clampStyle(2)}>
          <span className="font-medium">Gap:</span> {data?.reason ?? "Missing prerequisite."}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[10px]">
          {generated ? (
            <span className="rounded-full border px-2 py-0.5">ghost</span>
          ) : (
            <span className="rounded-full border px-2 py-0.5">source</span>
          )}
          {locked ? <span className="rounded-full border px-2 py-0.5">locked</span> : null}
          {completed ? <span className="rounded-full border px-2 py-0.5">learned</span> : null}
        </div>

        {/* Botón útil SOLO si está desbloqueado */}
        {!locked ? (
          <Button
            size="sm"
            variant="secondary"
            className="h-7 px-2 text-xs"
            onClick={(e) => {
              e.stopPropagation();
              data?.onOpen?.(id);
            }}
          >
            {generated ? "Learn prerequisite" : "Open"}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
