import { NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { normalizeRequestStatus } from "@/lib/request-status";

const requestUpdateSchema = z.object({
  status: z.enum(["NEW", "IN_PROGRESS", "WAITING", "COMPLETED"]).optional(),
  title: z.string().trim().min(1).max(200).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "You must be signed in to manage requests." }, { status: 401 });
    }

    const { id } = await context.params;
    const requestRecord = await prisma.request.findUnique({
      where: { id },
      include: { workspace: true },
    });

    if (!requestRecord) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }

    const workspaceAccess = await prisma.workspace.findFirst({
      where: {
        id: requestRecord.workspaceId,
        OR: [{ ownerId: user.id }, { members: { some: { userId: user.id, active: true } } }],
      },
    });

    if (!workspaceAccess) {
      return NextResponse.json({ error: "You do not have access to that workspace." }, { status: 403 });
    }

    const formData = await request.formData();
    const body = Object.fromEntries(formData.entries());
    const parsed = requestUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Please provide a valid request status." }, { status: 400 });
    }

    const status = parsed.data.status ? normalizeRequestStatus(parsed.data.status) : requestRecord.status;
    const updatedRecord = await prisma.request.update({
      where: { id },
      data: {
        status,
        title: parsed.data.title ?? requestRecord.title,
      },
    });

    await prisma.activity.create({
      data: {
        workspaceId: requestRecord.workspaceId,
        requestId: requestRecord.id,
        userId: user.id,
        type: "STATUS_CHANGED",
        message: `Request status changed to ${status}`,
      },
    });

    return NextResponse.redirect(new URL(`/requests/${updatedRecord.id}`, request.url));
  } catch (error) {
    console.error("request update failed", error);
    return NextResponse.json({ error: "Unable to update this request right now." }, { status: 500 });
  }
}
