"use client";

import { Handle, Position, type NodeProps } from "reactflow";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

type Data = {
  title: string;
  summary: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedTime: string;
  generated?: boolean;
  reason?: string;
  locked?: boolean;
  completed?: boolean;
};

export function ConceptNode(props: NodeProps<Data>) {
  const d = props.data;

  return (
    <Card
      className={[
        "h-[120px] w-[280px] p-3",
        d.locked ? "opacity-60" : "opacity-100",
        d.generated ? "border-dashed" : "",
      ].join(" ")}
    >
      <Handle type="target" position={Position.Left} />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate font-medium">{d.title}</div>

          <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
            {d.summary}
          </div>

          {d.generated && d.reason ? (
            <div className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">
              <span className="font-medium">Gap:</span> {d.reason}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col items-end gap-1">
          <Badge variant="secondary">{d.difficulty}</Badge>
          <span className="text-xs text-muted-foreground">{d.estimatedTime}</span>

          <div className="flex flex-wrap justify-end gap-1 pt-1">
            {d.completed ? <Badge>learned</Badge> : null}
            {d.locked ? <Badge variant="secondary">locked</Badge> : null}
            {d.generated ? <Badge variant="outline">ghost</Badge> : null}
          </div>
        </div>
      </div>

      <Handle type="source" position={Position.Right} />
    </Card>
  );
}
