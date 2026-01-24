import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col items-center justify-center px-6">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-3xl">DENDRITE</CardTitle>
          <p className="text-muted-foreground">
            Turn Chaos into Knowledge. Upload messy resources and get a living skill tree in seconds.
          </p>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground">
            PDFs • YouTube • Links • Notes → Knowledge Graph • Gap Filling • Quizzes • Socratic Tutor
          </div>
          <Button asChild>
            <Link href="/dashboard">Open Dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
