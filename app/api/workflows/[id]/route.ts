import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getWorkflowFormId, normalizeWorkflowSteps } from "@/lib/workflow";

const workflowStepSchema = z.object({
  name: z.string().trim().min(1).max(80).default("Step"),
  type: z.enum(["condition", "action"]).default("action"),
  description: z.string().trim().max(300).optional().default(""),
  condition: z.string().trim().max(2000).nullable().optional().default(null),
  action: z.string().trim().max(2000).nullable().optional().default(null),
  position: z.number().int().nonnegative().default(0),
});

const workflowUpdateSchema = z.object({
  workspaceId: z.string().min(1).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional().default(""),
  trigger: z.enum(["NEW_FORM_SUBMISSION"]).optional(),
  formId: z.string().min(1).optional(),
  enabled: z.boolean().optional(),
  steps: z.array(workflowStepSchema).default([]),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "You must be signed in to view this workflow." }, { status: 401 });
  }

  const { id } = await context.params;
  const workflow = await prisma.workflow.findUnique({
    where: { id },
    include: { steps: { orderBy: { position: "asc" } } },
  });

  if (!workflow) {
    return NextResponse.json({ error: "Workflow not found." }, { status: 404 });
  }

  const workspaceAccess = await prisma.workspace.findFirst({
    where: {
      id: workflow.workspaceId,
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
    },
  });

  if (!workspaceAccess) {
    return NextResponse.json({ error: "You do not have access to that workspace." }, { status: 403 });
  }

  return NextResponse.json({ workflow });
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "You must be signed in to update workflows." }, { status: 401 });
    }

    const { id } = await context.params;
    const workflow = await prisma.workflow.findUnique({
      where: { id },
      include: { steps: true },
    });

    if (!workflow) {
      return NextResponse.json({ error: "Workflow not found." }, { status: 404 });
    }

    const workspaceAccess = await prisma.workspace.findFirst({
      where: {
        id: workflow.workspaceId,
        OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
      },
    });

    if (!workspaceAccess) {
      return NextResponse.json({ error: "You do not have access to that workspace." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = workflowUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide a valid workflow payload." }, { status: 400 });
    }

    const persistedFormId = getWorkflowFormId(workflow as never);
    const selectedFormId = parsed.data.formId ?? persistedFormId ?? null;
    const formId = selectedFormId;
    const form = formId
      ? await prisma.form.findFirst({ where: { id: formId, workspaceId: workflow.workspaceId } })
      : await prisma.form.findFirst({ where: { workspaceId: workflow.workspaceId }, orderBy: { createdAt: "desc" } });

    if (!form) {
      return NextResponse.json({ error: "Please choose a valid form for this workflow." }, { status: 400 });
    }

    const normalizedSteps = normalizeWorkflowSteps(form.id, parsed.data.steps);
    const updatedWorkflow = await prisma.workflow.update({
      where: { id },
      data: {
        name: parsed.data.name ?? workflow.name,
        description: parsed.data.description === "" ? null : (parsed.data.description ?? workflow.description),
        trigger: parsed.data.trigger ?? workflow.trigger,
        active: typeof parsed.data.enabled === "boolean" ? parsed.data.enabled : workflow.active,
        steps: {
          deleteMany: {},
          create: normalizedSteps.map((step, index) => ({
            name: step.name,
            type: step.type,
            description: step.description || null,
            condition: step.condition || null,
            action: step.action || null,
            position: index,
          })),
        },
      },
      include: { steps: { orderBy: { position: "asc" } } },
    });

    return NextResponse.json({ ok: true, workflowId: updatedWorkflow.id, workflow: updatedWorkflow });
  } catch (error) {
    console.error("workflow update failed", error);
    return NextResponse.json({ error: "Unable to update this workflow right now." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "You must be signed in to delete workflows." }, { status: 401 });
  }

  const { id } = await context.params;
  const workflow = await prisma.workflow.findUnique({ where: { id } });

  if (!workflow) {
    return NextResponse.json({ error: "Workflow not found." }, { status: 404 });
  }

  const workspaceAccess = await prisma.workspace.findFirst({
    where: {
      id: workflow.workspaceId,
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
    },
  });

  if (!workspaceAccess) {
    return NextResponse.json({ error: "You do not have access to that workspace." }, { status: 403 });
  }

  await prisma.workflow.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
