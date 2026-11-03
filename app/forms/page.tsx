import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function FormsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const workspaces = await prisma.workspace.findMany({
    where: {
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
    },
    orderBy: { createdAt: "desc" },
  });

  const defaultWorkspace = workspaces[0];
  const forms = defaultWorkspace
    ? await prisma.form.findMany({
        where: { workspaceId: defaultWorkspace.id },
        include: { fields: { orderBy: { position: "asc" } } },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Forms</p>
            <h1 className="mt-2 text-3xl font-semibold">Form builder</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300">Dashboard</Link>
            <Link href="/forms/new" className="rounded-xl bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700">Create form</Link>
          </div>
        </header>

        {!defaultWorkspace ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-600">
            Create a workspace before building forms.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-700">Workspace</p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold text-slate-900">{defaultWorkspace.name}</h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">@{defaultWorkspace.slug}</span>
              </div>
            </div>

            {forms.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-600">
                No forms yet. Create the first form for this workspace.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {forms.map((form) => (
                  <article key={form.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{form.status}</p>
                        <h3 className="mt-2 text-xl font-semibold text-slate-900">{form.name}</h3>
                      </div>
                      {form.status === "PUBLISHED" ? (
                        <a href={`/f/${form.publicId}`} className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">Open</a>
                      ) : null}
                    </div>
                    <p className="mt-3 text-sm leading-6 text-slate-600">{form.description ?? "No description yet."}</p>
                    <div className="mt-5 flex items-center gap-2">
                      <Link href={`/forms/${form.id}`} className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-700">Edit</Link>
                      {form.status === "PUBLISHED" ? (
                        <a href={`/f/${form.publicId}`} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300">Preview</a>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
