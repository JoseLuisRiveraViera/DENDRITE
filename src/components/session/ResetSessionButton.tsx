"use client";

import { useDendriteStore } from "@/store/dendrite";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

export function ResetSessionButton() {
  const resetAll = useDendriteStore((s) => s.resetAll);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline">Reset Session</Button>
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reset this session?</AlertDialogTitle>
          <AlertDialogDescription>
            This will clear the current graph, learned nodes, chats, and quizzes stored in your browser.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              resetAll();
              toast.success("Session reset.");
            }}
          >
            Reset
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
