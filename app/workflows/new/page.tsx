import Link from "next/link";
import { redirect } from "next/navigation";

import { WorkflowBuilder } from "@/components/workflow-builder";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function NewWorkflowPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const workspace = await prisma.workspace.findFirst({
    where: {
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
    },
    orderBy: { createdAt: "desc" },
    include: { forms: { orderBy: { createdAt: "desc" } } },
  });

  if (!workspace) {
    return (
      <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
        <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-600">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Workflows</p>
          <h1 className="mt-3 text-3xl font-semibold">Create a workspace first</h1>
          <p className="mt-3 text-base text-slate-600">You need a workspace and a form before creating a workflow.</p>
          <div className="mt-6">
            <Link href="/dashboard" className="rounded-xl bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700">Go to dashboard</Link>
          </div>
        </div>
      </main>
    );
  }

  if (workspace.forms.length === 0) {
    return (
      <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
        <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-600">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Workflows</p>
          <h1 className="mt-3 text-3xl font-semibold">Create a form first</h1>
          <p className="mt-3 text-base text-slate-600">Publish a form in this workspace before creating a workflow tied to its submissions.</p>
          <div className="mt-6 flex items-center gap-3">
            <Link href="/forms/new" className="rounded-xl bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700">Create form</Link>
            <Link href="/workflows" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300">Back to workflows</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">New workflow</p>
            <h1 className="mt-2 text-3xl font-semibold">Build a deterministic response workflow</h1>
          </div>
          <Link href="/workflows" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300">Back to workflows</Link>
        </header>

        <WorkflowBuilder
          workspaceId={workspace.id}
          forms={workspace.forms.map((form) => ({ id: form.id, name: form.name, status: form.status }))}
        />
      </div>
    </main>
  );
}
