import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { REQUEST_STATUS_ORDER } from "@/lib/request-status";

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const requestRecord = await prisma.request.findUnique({
    where: { id },
    include: {
      form: true,
      activities: {
        orderBy: { createdAt: "desc" },
        include: { user: true },
      },
      workspace: true,
    },
  });

  if (!requestRecord) {
    notFound();
  }

  const workspaceAccess = await prisma.workspace.findFirst({
    where: {
      id: requestRecord.workspaceId,
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
    },
  });

  if (!workspaceAccess) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Request detail</p>
            <h1 className="mt-2 text-3xl font-semibold">{requestRecord.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/requests" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300">Back to queue</Link>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="space-y-4 text-sm text-slate-600">
              <div className="flex items-center justify-between"><span>Workspace</span><span className="font-medium text-slate-900">{requestRecord.workspace.name}</span></div>
              <div className="flex items-center justify-between"><span>Form</span><span className="font-medium text-slate-900">{requestRecord.form?.name ?? "Manual request"}</span></div>
              <div className="flex items-center justify-between"><span>Status</span><span className="font-medium text-slate-900">{requestRecord.status}</span></div>
              <div className="flex items-center justify-between"><span>Priority</span><span className="font-medium text-slate-900">{requestRecord.priority}</span></div>
              <div className="flex items-center justify-between"><span>Created</span><span className="font-medium text-slate-900">{new Date(requestRecord.createdAt).toLocaleString()}</span></div>
            </div>

            <form action={`/api/requests/${requestRecord.id}`} method="POST" className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Update status</span>
                <select name="status" defaultValue={requestRecord.status} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500">
                  {REQUEST_STATUS_ORDER.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </label>
              <button type="submit" className="mt-4 rounded-xl bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700">Update status</button>
            </form>
          </section>

          <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900">Activity</h2>
            <div className="mt-5 space-y-4">
              {requestRecord.activities.length === 0 ? (
                <p className="text-sm text-slate-600">No activity yet.</p>
              ) : (
                requestRecord.activities.map((activity) => (
                  <div key={activity.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{activity.type}</p>
                    <p className="mt-2 text-sm text-slate-700">{activity.message ?? "No message"}</p>
                    <p className="mt-2 text-xs text-slate-500">{new Date(activity.createdAt).toLocaleString()}</p>
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
