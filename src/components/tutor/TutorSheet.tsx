"use client";

import { useMemo, useState, useTransition } from "react";
import { tutorAction } from "@/app/actions/tutor";
import { useDendriteStore } from "@/store/dendrite";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

export function TutorSheet() {
  const selectedNodeId = useDendriteStore((s) => s.selectedNodeId);
  const selectNode = useDendriteStore((s) => s.selectNode);
  const node = useDendriteStore((s) => s.getSelectedNode());

  const chats = useDendriteStore((s) => s.chats);
  const pushMessage = useDendriteStore((s) => s.pushMessage);
  const resetChat = useDendriteStore((s) => s.resetChat);
  const markComplete = useDendriteStore((s) => s.markComplete);
  const completed = useDendriteStore((s) => s.completed);

  const messages = useMemo(() => {
    if (!selectedNodeId) return [];
    return chats[selectedNodeId] ?? [];
  }, [chats, selectedNodeId]);

  const [input, setInput] = useState("");
  const [isPending, startTransition] = useTransition();

  const open = Boolean(selectedNodeId && node);

  const onSend = () => {
    if (!node || !selectedNodeId) return;
    const text = input.trim();
    if (!text) return;

    pushMessage(selectedNodeId, { role: "user", text });
    setInput("");

    startTransition(async () => {
      const res = await tutorAction({
        node,
        messages: [...messages, { role: "user", text }],
        input: text,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      pushMessage(selectedNodeId, { role: "assistant", text: res.text });
    });
  };

  return (
    <Sheet open={open} onOpenChange={(v) => !v && selectNode(null)}>
      <SheetContent className="w-full sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{node?.title ?? "Tutor"}</SheetTitle>
          <p className="text-sm text-muted-foreground">{node?.summary}</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => selectedNodeId && resetChat(selectedNodeId)}
              disabled={!selectedNodeId}
            >
              Reset chat
            </Button>
            <Button
              size="sm"
              onClick={() => selectedNodeId && markComplete(selectedNodeId)}
              disabled={!selectedNodeId || completed[selectedNodeId] === true}
            >
              {selectedNodeId && completed[selectedNodeId] ? "Learned" : "Mark as learned"}
            </Button>
          </div>
        </SheetHeader>

        <Separator className="my-4" />

        <ScrollArea className="h-[55vh] rounded-md border p-3">
          <div className="flex flex-col gap-3">
            {messages.length === 0 ? (
              <div className="text-sm text-muted-foreground">
                Ask for an explanation, an example, or a mini-quiz.
              </div>
            ) : null}

            {messages.map((m, idx) => (
              <div
                key={idx}
                className={[
                  "max-w-[92%] rounded-lg px-3 py-2 text-sm",
                  m.role === "user"
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "bg-muted text-foreground",
                ].join(" ")}
              >
                {m.text}
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="mt-4 flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question..."
            onKeyDown={(e) => {
              if (e.key === "Enter") onSend();
            }}
            disabled={isPending}
          />
          <Button onClick={onSend} disabled={isPending}>
            {isPending ? "..." : "Send"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
