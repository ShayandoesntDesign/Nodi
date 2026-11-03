import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function RequestsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const workspaces = await prisma.workspace.findMany({
    where: {
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
    },
    select: { id: true },
  });

  const requests = await prisma.request.findMany({
    where: {
      workspaceId: {
        in: workspaces.map((workspace) => workspace.id),
      },
    },
    include: {
      form: true,
      requester: true,
      assignee: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Requests</p>
            <h1 className="mt-2 text-3xl font-semibold">Request queue</h1>
          </div>
          <Link href="/dashboard" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300">Dashboard</Link>
        </header>

        {requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-600">
            No requests yet. Publish a form to start routing submissions into this queue.
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <article key={request.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{request.status}</p>
                    <h2 className="mt-2 text-xl font-semibold text-slate-900">{request.title}</h2>
                  </div>
                  <Link href={`/requests/${request.id}`} className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-700">Open request</Link>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                  {request.form ? <span>Form: {request.form.name}</span> : null}
                  <span>Priority: {request.priority}</span>
                  <span>Created {new Date(request.createdAt).toLocaleDateString()}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
