import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function WorkflowsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const workspaces = await prisma.workspace.findMany({
    where: {
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
    },
    select: { id: true, name: true, slug: true },
    orderBy: { createdAt: "desc" },
  });

  const workflows = await prisma.workflow.findMany({
    where: {
      workspaceId: {
        in: workspaces.map((workspace) => workspace.id),
      },
    },
    include: {
      steps: { orderBy: { position: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Workflows</p>
            <h1 className="mt-2 text-3xl font-semibold">Workflow management</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300">Dashboard</Link>
            <Link href="/workflows/new" className="rounded-xl bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700">Create workflow</Link>
          </div>
        </header>

        {workflows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-600">
            No workflows yet. Create a workflow to route form submissions into deterministic actions.
          </div>
        ) : (
          <div className="space-y-4">
            {workflows.map((workflow) => (
              <article key={workflow.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{workflow.trigger}</p>
                      <span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${workflow.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                        {workflow.active ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                    <h2 className="mt-2 text-xl font-semibold text-slate-900">{workflow.name}</h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link href={`/workflows/${workflow.id}`} className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-700">Open</Link>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                  <span>{workflow.steps.length} steps</span>
                  <span>Updated {new Date(workflow.updatedAt).toLocaleDateString()}</span>
                  <span>{workflow.description || "No description"}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
