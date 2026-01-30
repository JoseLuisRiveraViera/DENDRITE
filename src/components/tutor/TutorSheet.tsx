"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { tutorAction } from "@/app/actions/tutor";
import { generateQuizAction } from "@/app/actions/quiz";
import { useDendriteStore } from "@/store/dendrite";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { QuizPanel } from "@/components/tutor/QuizPanel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";

export function TutorSheet() {
  const selectedNodeId = useDendriteStore((s) => s.selectedNodeId);
  const selectNode = useDendriteStore((s) => s.selectNode);
  const node = useDendriteStore((s) => s.getSelectedNode());

  const chats = useDendriteStore((s) => s.chats);
  const pushMessage = useDendriteStore((s) => s.pushMessage);
  const resetChat = useDendriteStore((s) => s.resetChat);

  const markComplete = useDendriteStore((s) => s.markComplete);
  const completed = useDendriteStore((s) => s.completed);

  const quizzes = useDendriteStore((s) => s.quizzes);
  const setQuiz = useDendriteStore((s) => s.setQuiz);
  const clearQuiz = useDendriteStore((s) => s.clearQuiz);

  const messages = useMemo(() => {
    if (!selectedNodeId) return [];
    return chats[selectedNodeId] ?? [];
  }, [chats, selectedNodeId]);

  const quiz = selectedNodeId ? quizzes[selectedNodeId] : undefined;

  const [input, setInput] = useState("");

  const [isTutorPending, startTutorTransition] = useTransition();
  const [isQuizPending, startQuizTransition] = useTransition();

  const open = Boolean(selectedNodeId && node);

  const onSend = () => {
    if (!node || !selectedNodeId) return;
    const text = input.trim();
    if (!text) return;

    pushMessage(selectedNodeId, { role: "user", text });
    setInput("");

    startTutorTransition(async () => {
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

  const onGenerateQuiz = () => {
    if (!node || !selectedNodeId) return;

    startQuizTransition(async () => {
      const res = await generateQuizAction({
        node,
        messages,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      setQuiz(selectedNodeId, res.quiz);
      toast.success("Quiz generated.");
    });
  };

  // ✅ Quick Start for ghost nodes: mini-lesson + auto quiz
  const onQuickStart = () => {
    if (!node || !selectedNodeId) return;

    const prompt =
      [
        "Quick start mini-lesson:",
        "- Explain this concept in 5 bullet points.",
        "- Give 1 small worked example (step-by-step).",
        "- End with 2 short check questions (not multiple-choice).",
        "Keep it concise and aligned with the node difficulty.",
      ].join("\n");

    pushMessage(selectedNodeId, { role: "user", text: prompt });

    startTutorTransition(async () => {
      const res = await tutorAction({
        node,
        messages: [...messages, { role: "user", text: prompt }],
        input: prompt,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      pushMessage(selectedNodeId, { role: "assistant", text: res.text });

      // auto quiz after lesson
      const qres = await generateQuizAction({
        node,
        messages: [...messages, { role: "user", text: prompt }, { role: "assistant", text: res.text }],
      });

      if (!qres.ok) {
        toast.error(qres.error);
        return;
      }

      setQuiz(selectedNodeId, qres.quiz);
      toast.success("Mini-lesson + quiz ready.");
    });
  };

  return (
    <Sheet open={open} onOpenChange={(v) => !v && selectNode(null)}>
      <SheetContent className="w-full sm:max-w-xl flex h-dvh flex-col overflow-hidden">
        <SheetHeader>
          <SheetTitle>{node?.title ?? "Tutor"}</SheetTitle>
          <p className="text-sm text-muted-foreground">{node?.summary}</p>

          {node?.generated ? (
            <div className="pt-3">
              <Alert>
                <AlertTitle>Ghost node (gap filler)</AlertTitle>
                <AlertDescription>
                  {node.reason ? node.reason : "This prerequisite was added to fill a missing gap."}
                </AlertDescription>
              </Alert>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2 pt-3">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => selectedNodeId && resetChat(selectedNodeId)}
              disabled={!selectedNodeId || isTutorPending}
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

            {node?.generated ? (
              <Button
                size="sm"
                variant="default"
                onClick={onQuickStart}
                disabled={!selectedNodeId || !node || isTutorPending || isQuizPending}
              >
                Quick start
              </Button>
            ) : null}

            <Button
              size="sm"
              variant="outline"
              onClick={onGenerateQuiz}
              disabled={!selectedNodeId || !node || isQuizPending}
            >
              {isQuizPending ? "Generating quiz..." : "Generate quiz"}
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={() => selectedNodeId && clearQuiz(selectedNodeId)}
              disabled={!selectedNodeId || !quiz}
            >
              Clear quiz
            </Button>
          </div>
        </SheetHeader>

        <Separator className="my-4" />

        {/* ✅ Un solo ScrollArea: quiz + chat */}
        <ScrollArea className="flex-1 min-h-0 rounded-md border">
          <div className="p-3 flex flex-col gap-3">
            {quiz ? (
              <>
                <QuizPanel quiz={quiz} />
                <Separator className="my-3" />
              </>
            ) : null}

            {messages.length === 0 ? (
              <div className="text-sm text-muted-foreground">
                Ask for an explanation, an example, or hit Quick start (ghost nodes).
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
                {m.role === "assistant" ? (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                  </div>
                ) : (
                  m.text
                )}
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* ✅ Input multiline: Shift+Enter = newline, Enter = send */}
        <div className="mt-4 flex gap-2 items-end">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question... (Enter to send, Shift+Enter for newline)"
            className="min-h-[44px] max-h-40 resize-none"
            disabled={isTutorPending}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
              // Shift+Enter se queda normal (salto de línea)
            }}
          />
          <Button onClick={onSend} disabled={isTutorPending}>
            {isTutorPending ? "..." : "Send"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
