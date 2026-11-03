import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { WorkflowActions } from "@/components/workflow-actions";
import { WorkflowBuilder } from "@/components/workflow-builder";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getWorkflowFormId } from "@/lib/workflow";

export default async function WorkflowDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const workflow = await prisma.workflow.findUnique({
    where: { id },
    include: { steps: { orderBy: { position: "asc" } }, executions: { orderBy: { createdAt: "desc" }, take: 5, include: { stepExecutions: { orderBy: { startedAt: "asc" } } } } },
  });

  if (!workflow) {
    notFound();
  }

  const workspace = await prisma.workspace.findFirst({
    where: {
      id: workflow.workspaceId,
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
    },
    include: {
      forms: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!workspace) {
    notFound();
  }

  const formId = getWorkflowFormId(workflow);
  const lastExecution = workflow.executions[0] ?? null;

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Workflow detail</p>
            <h1 className="mt-2 text-3xl font-semibold">{workflow.name}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/workflows" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300">Back to workflows</Link>
            <form action={`/api/workflows/${workflow.id}/toggle`} method="POST" className="inline-flex">
              <input type="hidden" name="enabled" value={workflow.active ? "false" : "true"} />
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700">
                {workflow.active ? "Disable" : "Enable"}
              </button>
            </form>
            <WorkflowActions workflowId={workflow.id} workflowName={workflow.name} />
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <WorkflowBuilder
            workspaceId={workspace.id}
            forms={workspace.forms.map((form) => ({ id: form.id, name: form.name, status: form.status }))}
            workflow={{
              id: workflow.id,
              name: workflow.name,
              description: workflow.description,
              trigger: workflow.trigger,
              active: workflow.active,
              formId: formId ?? workspace.forms[0]?.id ?? null,
              steps: workflow.steps.map((step) => ({
                id: step.id,
                name: step.name,
                type: step.type,
                description: step.description,
                condition: step.condition,
                action: step.action,
                position: step.position,
              })),
            }}
          />

          <aside className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Workflow status</h2>
              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <div className="flex items-center justify-between"><span>Trigger</span><span className="font-medium text-slate-900">{workflow.trigger}</span></div>
                <div className="flex items-center justify-between"><span>State</span><span className="font-medium text-slate-900">{workflow.active ? "Enabled" : "Disabled"}</span></div>
                <div className="flex items-center justify-between"><span>Form</span><span className="font-medium text-slate-900">{workspace.forms.find((form) => form.id === formId)?.name ?? "Not set"}</span></div>
                <div className="flex items-center justify-between"><span>Steps</span><span className="font-medium text-slate-900">{workflow.steps.length}</span></div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Execution history</h2>
              <div className="mt-4 space-y-3">
                {lastExecution ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">{lastExecution.status}</p>
                    <p className="mt-1">Started {new Date(lastExecution.startedAt).toLocaleString()}</p>
                    {lastExecution.completedAt ? <p className="mt-1">Completed {new Date(lastExecution.completedAt).toLocaleString()}</p> : null}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">No executions recorded yet.</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
