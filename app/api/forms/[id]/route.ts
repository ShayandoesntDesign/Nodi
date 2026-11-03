import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const formFieldSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1).max(160),
  type: z.enum(["short_text", "long_text", "email", "phone", "number", "select"]),
  required: z.boolean().default(false),
  description: z.string().trim().max(300).optional().default(""),
  config: z.string().optional().default(""),
  position: z.number().int().nonnegative().default(0),
});

const formUpdateSchema = z.object({
  workspaceId: z.string().min(1).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional().default(""),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
  fields: z.array(formFieldSchema).default([]),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "You must be signed in to view forms." }, { status: 401 });
  }

  const { id } = await context.params;
  const form = await prisma.form.findUnique({
    where: { id },
    include: { fields: { orderBy: { position: "asc" } } },
  });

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

  return NextResponse.json({ form });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "You must be signed in to update forms." }, { status: 401 });
    }

    const { id } = await context.params;
    const form = await prisma.form.findUnique({
      where: { id },
      include: { fields: true },
    });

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

    const body = await request.json();
    const parsed = formUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide valid form data before saving." }, { status: 400 });
    }

    const updatedForm = await prisma.form.update({
      where: { id },
      data: {
        name: parsed.data.name ?? form.name,
        description: parsed.data.description === "" ? null : (parsed.data.description ?? form.description),
        status: parsed.data.status ?? form.status,
        fields: {
          deleteMany: {},
          create: parsed.data.fields.map((field, index) => ({
            label: field.label,
            type: field.type,
            required: field.required,
            description: field.description || null,
            config: field.config || "",
            position: field.position ?? index,
          })),
        },
      },
      include: { fields: { orderBy: { position: "asc" } } },
    });

    return NextResponse.json({ ok: true, form: updatedForm });
  } catch (error) {
    console.error("form update failed", error);
    return NextResponse.json({ error: "Unable to update this form right now." }, { status: 500 });
  }
}
