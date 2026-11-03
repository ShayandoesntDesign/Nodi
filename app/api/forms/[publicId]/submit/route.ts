import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buildSubmissionTitle, validateFieldValue } from "@/lib/form-submission";
import { normalizeRequestStatus } from "@/lib/request-status";
import { buildExecutionContext, evaluateCondition, executeWorkflowAction, getWorkflowFormId, parseJsonValue } from "@/lib/workflow";

async function finalizeWorkflowExecution(
  requestRecord: {
    id: string;
    workspaceId: string;
    title: string;
    status: string;
    assigneeId?: string | null;
    userId?: string | null;
    form?: { id?: string; name?: string } | null;
    activities?: Array<{ type?: string; message?: string | null }>;
    workspace?: { members?: Array<{ id: string; userId: string; role?: string | null; user?: { id?: string; name?: string | null; email?: string | null } }> };
  },
  workflow: {
    id: string;
    steps: Array<{ id: string; type: string; condition?: string | null; action?: string | null; name?: string | null; position: number }>;
  },
) {
  const context = buildExecutionContext(requestRecord as never);
  const execution = await prisma.workflowExecution.create({
    data: {
      workflowId: workflow.id,
      requestId: requestRecord.id,
      status: "PENDING",
      startedAt: new Date(),
    },
  });

  let allowExecution = true;
  let finalStatus = "COMPLETED";

  for (const step of workflow.steps) {
    const stepExecution = await prisma.workflowStepExecution.create({
      data: {
        workflowExecutionId: execution.id,
        workflowStepId: step.id,
        status: "PENDING",
        startedAt: new Date(),
      },
    });

    if (step.type === "condition") {
      const condition = parseJsonValue<{ field?: string; operator?: string; value?: string }>(step.condition);
      const normalizedCondition = condition
        ? {
            field: condition.field ?? "",
            operator: (condition.operator ?? "equals") as "equals" | "not_equals" | "contains" | "greater_than" | "less_than",
            value: condition.value ?? "",
          }
        : null;
      const matched = normalizedCondition ? evaluateCondition(normalizedCondition, context) : true;

      if (condition?.field === "formId") {
        allowExecution = matched;
      }

      await prisma.workflowStepExecution.update({
        where: { id: stepExecution.id },
        data: {
          status: matched ? "COMPLETED" : "SKIPPED",
          output: JSON.stringify({ matched, field: condition?.field ?? null }),
          completedAt: new Date(),
        },
      });

      continue;
    }

    if (!allowExecution) {
      await prisma.workflowStepExecution.update({
        where: { id: stepExecution.id },
        data: {
          status: "SKIPPED",
          output: JSON.stringify({ skipped: true }),
          completedAt: new Date(),
        },
      });
      continue;
    }

    const action = parseJsonValue<{ actionType?: string; memberId?: string; status?: string; title?: string; description?: string; assigneeId?: string; dueDate?: string; email?: string; message?: string }>(step.action);
    const result = executeWorkflowAction(action as never, {
      id: requestRecord.id,
      workspaceId: requestRecord.workspaceId,
      title: requestRecord.title,
      status: requestRecord.status,
      assigneeId: requestRecord.assigneeId,
      form: requestRecord.form,
    }, requestRecord.workspace?.members ?? []);

    if (!result.ok) {
      finalStatus = "FAILED";
      await prisma.workflowStepExecution.update({
        where: { id: stepExecution.id },
        data: {
          status: "FAILED",
          output: JSON.stringify(result),
          error: result.message,
          completedAt: new Date(),
        },
      });
      continue;
    }

    if (action?.actionType === "ASSIGN_MEMBER") {
      await prisma.request.update({
        where: { id: requestRecord.id },
        data: {
          assigneeId: action.memberId ?? requestRecord.assigneeId,
        },
      });

      await prisma.activity.create({
        data: {
          workspaceId: requestRecord.workspaceId,
          requestId: requestRecord.id,
          userId: requestRecord.userId ?? null,
          type: "MEMBER_ASSIGNED",
          message: result.message,
        },
      });
    }

    if (action?.actionType === "CHANGE_STATUS") {
      const nextStatus = normalizeRequestStatus(action.status ?? requestRecord.status);
      await prisma.request.update({
        where: { id: requestRecord.id },
        data: {
          status: nextStatus,
        },
      });

      await prisma.activity.create({
        data: {
          workspaceId: requestRecord.workspaceId,
          requestId: requestRecord.id,
          userId: requestRecord.userId ?? null,
          type: "STATUS_CHANGED",
          message: result.message,
        },
      });
    }

    if (action?.actionType === "CREATE_TASK") {
      await prisma.task.create({
        data: {
          workspaceId: requestRecord.workspaceId,
          requestId: requestRecord.id,
          title: action.title || "Follow-up task",
          description: action.description || null,
          assigneeId: action.assigneeId || null,
          status: "TODO",
          dueDate: action.dueDate ? new Date(action.dueDate) : null,
        },
      });

      await prisma.activity.create({
        data: {
          workspaceId: requestRecord.workspaceId,
          requestId: requestRecord.id,
          userId: requestRecord.userId ?? null,
          type: "TASK_CREATED",
          message: result.message,
        },
      });
    }

    if (action?.actionType === "SEND_EMAIL") {
      await prisma.activity.create({
        data: {
          workspaceId: requestRecord.workspaceId,
          requestId: requestRecord.id,
          userId: requestRecord.userId ?? null,
          type: "EMAIL_SENT",
          message: JSON.stringify({ email: action.email, message: action.message ?? result.message }),
        },
      });
    }

    if (action?.actionType === "ADD_NOTE") {
      await prisma.activity.create({
        data: {
          workspaceId: requestRecord.workspaceId,
          requestId: requestRecord.id,
          userId: requestRecord.userId ?? null,
          type: "INTERNAL_NOTE",
          message: action.message || result.message,
        },
      });
    }

    await prisma.workflowStepExecution.update({
      where: { id: stepExecution.id },
      data: {
        status: "COMPLETED",
        output: JSON.stringify(result),
        completedAt: new Date(),
      },
    });
  }

  await prisma.workflowExecution.update({
    where: { id: execution.id },
    data: {
      status: finalStatus,
      completedAt: new Date(),
    },
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ publicId: string }> },
) {
  try {
    const { publicId } = await context.params;
    const form = await prisma.form.findUnique({
      where: { publicId },
      include: { fields: { orderBy: { position: "asc" } } },
    });

    if (!form) {
      return NextResponse.json({ error: "Form not found." }, { status: 404 });
    }

    if (form.status !== "PUBLISHED") {
      return NextResponse.json({ error: "This form is not yet published." }, { status: 403 });
    }

    const formData = await request.formData();
    const values: Record<string, string> = {};
    const errors: Record<string, string> = {};

    for (const field of form.fields) {
      const rawValue = formData.get(field.id) ?? "";
      const validation = validateFieldValue(field, rawValue);

      if (!validation.isValid) {
        errors[field.id] = validation.error ?? "Invalid value.";
        continue;
      }

      values[field.id] = validation.value;
    }

    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        {
          error: "Please correct the highlighted issues and try again.",
          errors,
        },
        { status: 400 },
      );
    }

    const currentUser = await getCurrentUser();
    const title = buildSubmissionTitle(form.name, values);
    const requestRecord = await prisma.request.create({
      data: {
        workspaceId: form.workspaceId,
        formId: form.id,
        userId: currentUser?.id ?? null,
        title,
        status: "NEW",
        priority: "NORMAL",
      },
    });

    await prisma.activity.create({
      data: {
        workspaceId: form.workspaceId,
        requestId: requestRecord.id,
        userId: currentUser?.id ?? null,
        type: "FORM_SUBMITTED",
        message: JSON.stringify(values),
      },
    });

    const requestWithContext = await prisma.request.findUnique({
      where: { id: requestRecord.id },
      include: {
        form: true,
        activities: { orderBy: { createdAt: "desc" } },
        workspace: {
          include: {
            members: {
              include: { user: true },
            },
          },
        },
      },
    });

    const workflows = await prisma.workflow.findMany({
      where: {
        workspaceId: form.workspaceId,
        active: true,
        trigger: "NEW_FORM_SUBMISSION",
      },
      include: { steps: { orderBy: { position: "asc" } } },
    });

    for (const workflow of workflows) {
      const workflowFormId = getWorkflowFormId(workflow);
      if (workflowFormId && workflowFormId !== form.id) {
        continue;
      }

      if (requestWithContext) {
        await finalizeWorkflowExecution(requestWithContext, workflow);
      }
    }

    return NextResponse.json({
      ok: true,
      requestId: requestRecord.id,
      message: "Your submission has been recorded. Thanks for reaching out.",
    });
  } catch (error) {
    console.error("form submission failed", error);
    return NextResponse.json({ error: "Unable to submit this form right now." }, { status: 500 });
  }
}
