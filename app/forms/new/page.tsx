import Link from "next/link";
import { redirect } from "next/navigation";

import { FormBuilder } from "@/components/form-builder";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function NewFormPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const workspace = await prisma.workspace.findFirst({
    where: {
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
    },
    orderBy: { createdAt: "desc" },
  });

  if (!workspace) {
    return (
      <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
        <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-slate-600">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Forms</p>
          <h1 className="mt-3 text-3xl font-semibold">Create a workspace first</h1>
          <p className="mt-3 text-base text-slate-600">You need a workspace before you can create and publish forms.</p>
          <div className="mt-6">
            <Link href="/dashboard" className="rounded-xl bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700">Go to dashboard</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">New form</p>
            <h1 className="mt-2 text-3xl font-semibold">Build a intake flow</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/forms" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300">Back to forms</Link>
          </div>
        </header>

        <FormBuilder workspaceId={workspace.id} />
      </div>
    </main>
  );
}
