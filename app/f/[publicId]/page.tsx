import Link from "next/link";
import { notFound } from "next/navigation";

import { PublicFormClient } from "@/components/public-form-client";
import { prisma } from "@/lib/db";

export default async function PublicFormPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  const form = await prisma.form.findUnique({
    where: { publicId },
    include: { fields: { orderBy: { position: "asc" } } },
  });

  if (!form || form.status !== "PUBLISHED") {
    notFound();
  }

  return (
    <main className="min-h-screen bg-stone-50 px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 text-center text-sm text-slate-500">
          <Link href="/" className="font-medium text-slate-700">Nodi</Link>
        </div>
        <PublicFormClient form={{
          id: form.id,
          name: form.name,
          description: form.description,
          publicId: form.publicId,
          fields: form.fields.map((field) => ({
            id: field.id,
            label: field.label,
            type: field.type,
            required: field.required,
            description: field.description,
            config: field.config,
          })),
        }} />
      </div>
    </main>
  );
}
