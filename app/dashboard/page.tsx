import Link from "next/link";
import { redirect } from "next/navigation";

import { WorkspaceCreator } from "@/components/workspace-creator";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const workspaces = await prisma.workspace.findMany({
    where: {
      OR: [
        { ownerId: user.id },
        { members: { some: { userId: user.id, active: true } } },
      ],
    },
    include: {
      owner: true,
      _count: {
        select: {
          members: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
              Workspace dashboard
            </p>
            <h1 className="mt-2 text-3xl font-semibold">Welcome back, {user.name ?? "there"}</h1>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300">
              Home
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700">
                Log out
              </button>
            </form>
          </div>
        </header>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Your workspaces</h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
                {workspaces.length} total
              </span>
            </div>

            <div className="mb-5 flex flex-wrap gap-3">
              <Link href="/forms" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300">Forms</Link>
              <Link href="/requests" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300">Requests</Link>
              <Link href="/workflows" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300">Workflows</Link>
            </div>

            {workspaces.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-600">
                No workspaces yet. Create one to begin routing requests and forms.
              </div>
            ) : (
              <div className="space-y-4">
                {workspaces.map((workspace) => (
                  <article key={workspace.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                          {workspace.ownerId === user.id ? "Owner" : "Member"}
                        </p>
                        <h3 className="mt-2 text-xl font-semibold text-slate-900">{workspace.name}</h3>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        @{workspace.slug}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-4 text-sm text-slate-600">
                      <span>{workspace._count.members} members</span>
                      <span>Created {new Date(workspace.createdAt).toLocaleDateString()}</span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <WorkspaceCreator />
        </div>
      </div>
    </main>
  );
}
