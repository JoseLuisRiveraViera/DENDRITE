import { ChaosBucketDialog } from "@/components/ingest/ChaosBucketDialog";
import { GraphCanvas } from "@/components/graph/GraphCanvas";
import { TutorSheet } from "@/components/tutor/TutorSheet";

export default function DashboardPage() {
  return (
    <main className="mx-auto flex h-dvh min-h-0 max-w-7xl flex-col gap-4 px-6 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Ingest chaos → generate a living skill tree → learn node-by-node.
          </p>
        </div>
        <ChaosBucketDialog />
      </header>

<section className="h-[75dvh] overflow-hidden rounded-xl border bg-card">
  <GraphCanvas />
</section>


      <TutorSheet />
    </main>
  );
}
