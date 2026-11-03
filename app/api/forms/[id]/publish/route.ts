import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "You must be signed in to publish a form." }, { status: 401 });
    }

    const { id } = await context.params;
    const form = await prisma.form.findUnique({ where: { id }, include: { fields: { orderBy: { position: "asc" } } } });

    if (!form) {
      return NextResponse.json({ error: "Form not found." }, { status: 404 });
    }

    const workspaceAccess = await prisma.workspace.findFirst({
      where: {
        id: form.workspaceId,
        OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
      },
    });

    if (!workspaceAccess) {
      return NextResponse.json({ error: "You do not have access to that workspace." }, { status: 403 });
    }

    if (form.fields.length === 0) {
      return NextResponse.json({ error: "Add at least one field before publishing the form." }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const updatedForm = await prisma.form.update({
      where: { id },
      data: {
        name: typeof body.name === "string" ? body.name : form.name,
        description: typeof body.description === "string" ? body.description || null : form.description,
        status: "PUBLISHED",
      },
    });

    return NextResponse.json({ ok: true, publicId: updatedForm.publicId });
  } catch (error) {
    console.error("form publish failed", error);
    return NextResponse.json({ error: "Unable to publish this form right now." }, { status: 500 });
  }
}
