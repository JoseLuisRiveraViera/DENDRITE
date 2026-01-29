"use client";

import { useMemo, useState } from "react";
import type { Quiz } from "@/lib/quizSchema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export function QuizPanel({ quiz }: { quiz: Quiz }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [reveal, setReveal] = useState(false);

  const score = useMemo(() => {
    let correct = 0;
    for (const q of quiz.questions) {
      if (answers[q.id] === q.answerIndex) correct++;
    }
    return { correct, total: quiz.questions.length };
  }, [answers, quiz.questions]);

  return (
    <Card className="mt-3">
      <CardHeader className="space-y-1">
        <CardTitle className="text-base">{quiz.title}</CardTitle>
        <div className="text-xs text-muted-foreground">
          Score: {score.correct}/{score.total}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {quiz.questions.map((q, idx) => {
          const picked = answers[q.id];
          const isCorrect = picked === q.answerIndex;

          return (
            <div key={q.id} className="space-y-2">
              <div className="text-sm font-medium">
                {idx + 1}. {q.question}
              </div>

              <RadioGroup
                value={picked === undefined ? "" : String(picked)}
                onValueChange={(v) => setAnswers((a) => ({ ...a, [q.id]: Number(v) }))}
                className="space-y-2"
              >
                {q.choices.map((c, i) => {
                  const show = reveal;
                  const correctChoice = i === q.answerIndex;
                  const pickedChoice = i === picked;

                  return (
                    <div
                      key={i}
                      className={[
                        "flex items-start gap-2 rounded-md border p-2",
                        show && correctChoice ? "border-green-500/40 bg-green-500/5" : "",
                        show && pickedChoice && !correctChoice ? "border-red-500/40 bg-red-500/5" : "",
                      ].join(" ")}
                    >
                      <RadioGroupItem value={String(i)} id={`${q.id}-${i}`} />
                      <Label htmlFor={`${q.id}-${i}`} className="text-sm leading-snug">
                        {c}
                      </Label>
                    </div>
                  );
                })}
              </RadioGroup>

              {reveal ? (
                <div className="rounded-md border bg-muted/30 p-2 text-xs text-muted-foreground">
                  <div className="font-medium text-foreground">
                    {picked === undefined
                      ? "No answer selected."
                      : isCorrect
                      ? "Correct."
                      : "Not quite."}
                  </div>
                  <div className="mt-1">{q.explanation}</div>
                </div>
              ) : null}

              <Separator />
            </div>
          );
        })}

        <div className="flex flex-wrap gap-2">
          <Button variant={reveal ? "secondary" : "default"} onClick={() => setReveal((r) => !r)}>
            {reveal ? "Hide answers" : "Reveal answers"}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setAnswers({});
              setReveal(false);
            }}
          >
            Reset quiz
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
