import { ChaosBucketDialog } from "@/components/ingest/ChaosBucketDialog";
import { GraphCanvas } from "@/components/graph/GraphCanvas";
import { TutorSheet } from "@/components/tutor/TutorSheet";
import { ResetSessionButton } from "@/components/session/ResetSessionButton";
import { ShareSessionButton } from "@/components/session/ShareSessionButton";
import { SessionHydrator } from "@/components/session/SessionHydrator";
import { SessionSync } from "@/components/session/SessionSync";
import { getSession } from "@/lib/sessionStore";
import { GraphTimeTravelDialog } from "@/components/history/GraphTimeTravelDialog";


export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  // ✅ soporta Next que manda searchParams como Promise, y también objeto normal
  searchParams?: { s?: string } | Promise<{ s?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const requestedId = sp?.s ? String(sp.s) : undefined;

  let session = null;
  if (requestedId) {
    try {
      session = await getSession(requestedId);
    } catch {
      session = null;
    }
  }

  return (
    <main className="mx-auto flex h-dvh min-h-0 max-w-7xl flex-col gap-4 px-6 py-6">
      <SessionHydrator requestedId={requestedId} session={session} />
      <SessionSync />

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Ingest chaos → generate a living skill tree → learn node-by-node.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ShareSessionButton />
          <ResetSessionButton />
          <ChaosBucketDialog />
          <GraphTimeTravelDialog />
        </div>
      </header>

      <section className="flex-1 min-h-0 overflow-hidden rounded-xl border bg-card">
        <GraphCanvas />
      </section>

      <TutorSheet />
    </main>
  );
}
