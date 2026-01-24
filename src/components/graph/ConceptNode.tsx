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
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant="secondary">{d.difficulty}</Badge>
          <span className="text-xs text-muted-foreground">{d.estimatedTime}</span>
          {d.completed ? <Badge>learned</Badge> : null}
          {d.generated ? <span className="text-[10px] text-muted-foreground">ghost</span> : null}
        </div>
      </div>
      <Handle type="source" position={Position.Right} />
    </Card>
  );
}
