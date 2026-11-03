import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { normalizeWorkflowSteps } from "@/lib/workflow";

const workflowStepSchema = z.object({
  name: z.string().trim().min(1).max(80).default("Step"),
  type: z.enum(["condition", "action"]).default("action"),
  description: z.string().trim().max(300).optional().default(""),
  condition: z.string().trim().max(2000).nullable().optional().default(null),
  action: z.string().trim().max(2000).nullable().optional().default(null),
  position: z.number().int().nonnegative().default(0),
});

const workflowSchema = z.object({
  workspaceId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional().default(""),
  trigger: z.enum(["NEW_FORM_SUBMISSION"]).default("NEW_FORM_SUBMISSION"),
  formId: z.string().min(1),
  enabled: z.boolean().default(true),
  steps: z.array(workflowStepSchema).default([]),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "You must be signed in to view workflows." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const workspaceId = searchParams.get("workspaceId");

  const workspace = workspaceId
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

  if (!workspace) {
    return NextResponse.json({ workflows: [] }, { status: 200 });
  }

  const workflows = await prisma.workflow.findMany({
    where: { workspaceId: workspace.id },
    include: { steps: { orderBy: { position: "asc" } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ workflows });
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "You must be signed in to create a workflow." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = workflowSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide a valid workflow definition." }, { status: 400 });
    }

    const workspace = await prisma.workspace.findFirst({
      where: {
        id: parsed.data.workspaceId,
        OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
      },
    });

    if (!workspace) {
      return NextResponse.json({ error: "You do not have access to that workspace." }, { status: 403 });
    }

    const form = await prisma.form.findFirst({
      where: {
        id: parsed.data.formId,
        workspaceId: workspace.id,
      },
    });

    if (!form) {
      return NextResponse.json({ error: "Please choose a form from this workspace." }, { status: 400 });
    }

    const normalizedSteps = normalizeWorkflowSteps(form.id, parsed.data.steps);
    const workflow = await prisma.workflow.create({
      data: {
        workspaceId: workspace.id,
        name: parsed.data.name,
        description: parsed.data.description || null,
        trigger: parsed.data.trigger,
        active: parsed.data.enabled,
        steps: {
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

    return NextResponse.json({ ok: true, workflowId: workflow.id, workflow });
  } catch (error) {
    console.error("workflow creation failed", error);
    return NextResponse.json({ error: "Unable to create this workflow right now." }, { status: 500 });
  }
}
