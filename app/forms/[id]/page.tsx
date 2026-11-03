import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { FormBuilder } from "@/components/form-builder";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function FormDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const form = await prisma.form.findUnique({
    where: { id },
    include: { fields: { orderBy: { position: "asc" } } },
  });

  if (!form) {
    notFound();
  }

  const workspace = await prisma.workspace.findFirst({
    where: {
      id: form.workspaceId,
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
    },
  });

  if (!workspace) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Form editor</p>
            <h1 className="mt-2 text-3xl font-semibold">{form.name}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/forms" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300">Back to forms</Link>
            {form.status === "PUBLISHED" ? (
              <a href={`/f/${form.publicId}`} className="rounded-xl bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-700">Preview</a>
            ) : null}
          </div>
        </header>

        <FormBuilder
          workspaceId={workspace.id}
          form={{
            id: form.id,
            name: form.name,
            description: form.description,
            publicId: form.publicId,
            status: form.status,
            fields: form.fields.map((field) => ({
              id: field.id,
              label: field.label,
              type: field.type as "short_text" | "long_text" | "email" | "phone" | "number" | "select",
              required: field.required,
              description: field.description ?? "",
              config: field.config ?? "",
              position: field.position,
            })),
          }}
        />
      </div>
    </main>
  );
}
