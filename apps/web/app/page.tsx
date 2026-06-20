import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <p className="mb-2 text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Health Check
        </p>
        <h1 className="mb-4 text-3xl font-bold text-card-foreground">Student AI Copilot</h1>
        <p className="mb-6 text-muted-foreground">
          Workshop scaffold is running. No product features are enabled yet.
        </p>
        <div className="flex items-center justify-center gap-3">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
          <span className="text-sm font-medium text-foreground">Status: OK</span>
        </div>
        <div className="mt-6">
          <Button variant="outline" disabled>
            Ready for Phase 1
          </Button>
        </div>
      </div>
    </main>
  );
}
