import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseWorkflowToggleRequest } from "@/lib/workflow";

const toggleSchema = z.object({
  enabled: z.boolean(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "You must be signed in to update workflows." }, { status: 401 });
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

    const body = await parseWorkflowToggleRequest(request);
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide a valid enabled state." }, { status: 400 });
    }

    const updatedWorkflow = await prisma.workflow.update({
      where: { id },
      data: { active: parsed.data.enabled },
    });

    return NextResponse.json({ ok: true, active: updatedWorkflow.active });
  } catch (error) {
    console.error("workflow toggle failed", error);
    return NextResponse.json({ error: "Unable to update this workflow right now." }, { status: 500 });
  }
}
