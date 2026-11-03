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

const formCreateSchema = z.object({
  workspaceId: z.string().min(1).optional(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional().default(""),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  fields: z.array(formFieldSchema).default([]),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "You must be signed in to view forms." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const workspaceId = searchParams.get("workspaceId") ?? null;

  const targetWorkspace = workspaceId
    ? await prisma.workspace.findFirst({
        where: {
          id: workspaceId,
          OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
        },
      })
    : await prisma.workspace.findFirst({
        where: {
          OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
        },
        orderBy: { createdAt: "desc" },
      });

  if (!targetWorkspace) {
    return NextResponse.json({ forms: [] }, { status: 200 });
  }

  const forms = await prisma.form.findMany({
    where: { workspaceId: targetWorkspace.id },
    include: { fields: { orderBy: { position: "asc" } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ forms });
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "You must be signed in to create a form." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = formCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide a valid form name and field setup." }, { status: 400 });
    }

    let workspaceId = parsed.data.workspaceId;
    if (!workspaceId) {
      const workspace = await prisma.workspace.findFirst({
        where: {
          OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
        },
        orderBy: { createdAt: "desc" },
      });

      if (!workspace) {
        return NextResponse.json({ error: "Create a workspace before creating a form." }, { status: 404 });
      }

      workspaceId = workspace.id;
    }

    const workspace = await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: "You do not have access to that workspace." }, { status: 403 });
    }

    const publicId = `form_${Math.random().toString(36).slice(2, 10)}`;
    const form = await prisma.form.create({
      data: {
        workspaceId,
        name: parsed.data.name,
        description: parsed.data.description || null,
        publicId,
        status: parsed.data.status,
        fields: {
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

    return NextResponse.json({ ok: true, form, formId: form.id });
  } catch (error) {
    console.error("form creation failed", error);
    return NextResponse.json({ error: "Unable to create this form right now." }, { status: 500 });
  }
}
