import { normalizeRequestStatus } from "./request-status";

export const WORKFLOW_TRIGGERS = ["NEW_FORM_SUBMISSION"] as const;
export const WORKFLOW_STEP_TYPES = ["condition", "action"] as const;
export const WORKFLOW_OPERATORS = ["equals", "not_equals", "contains", "greater_than", "less_than"] as const;
export const WORKFLOW_ACTION_TYPES = [
  "ASSIGN_MEMBER",
  "CHANGE_STATUS",
  "CREATE_TASK",
  "SEND_EMAIL",
  "ADD_NOTE",
] as const;

export type WorkflowTrigger = (typeof WORKFLOW_TRIGGERS)[number];
export type WorkflowStepType = (typeof WORKFLOW_STEP_TYPES)[number];
export type WorkflowOperator = (typeof WORKFLOW_OPERATORS)[number];
export type WorkflowActionType = (typeof WORKFLOW_ACTION_TYPES)[number];

export type WorkflowConditionConfig = {
  field: string;
  operator: WorkflowOperator;
  value: string;
};

export type WorkflowActionConfig = {
  actionType: WorkflowActionType;
  memberId?: string;
  status?: string;
  title?: string;
  description?: string;
  assigneeId?: string;
  dueDate?: string;
  email?: string;
  message?: string;
};

export type WorkflowEngineStep = {
  id?: string;
  type: WorkflowStepType;
  name: string;
  description?: string | null;
  condition?: string | null;
  action?: string | null;
  position: number;
};

export type WorkflowExecutionContext = {
  workspaceId: string;
  formId?: string | null;
  formName?: string | null;
  requestId: string;
  requestStatus: string;
  requestTitle: string;
  requesterId?: string | null;
  submission: Record<string, string>;
  values: Record<string, string>;
};

export function parseJsonValue<T>(value: string | null | undefined): T | null {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function getWorkflowFormId(workflow: { description?: string | null; steps?: Array<{ type?: string | null; condition?: string | null }>; formId?: string | null }): string | null {
  if (workflow.formId) {
    return workflow.formId;
  }

  const descriptionValue = parseJsonValue<{ formId?: string }>(workflow.description);
  if (descriptionValue?.formId) {
    return descriptionValue.formId;
  }

  const triggerStep = workflow.steps?.find((step) => String(step.type ?? "").toLowerCase() === "condition" && Boolean(step.condition));
  const condition = parseJsonValue<WorkflowConditionConfig>(triggerStep?.condition);
  if (condition?.field === "formId") {
    return condition.value ?? null;
  }

  return null;
}

export function buildWorkflowFormTriggerStep(formId: string, position = 0): WorkflowEngineStep {
  return {
    id: `trigger_${position}`,
    type: "condition",
    name: "Form match",
    description: "Only run this workflow for the selected form.",
    condition: JSON.stringify({ field: "formId", operator: "equals", value: formId }),
    action: null,
    position,
  };
}

export function normalizeWorkflowSteps(formId: string, steps: Array<{ name?: string; type?: string; condition?: string | null; action?: string | null; description?: string | null; position?: number }>) {
  const normalized = steps.map((step, index) => ({
    id: step.name ? `${step.name}-${index}` : `step_${index}`,
    type: step.type === "condition" ? "condition" : "action",
    name: step.name || (step.type === "condition" ? "Condition" : "Action"),
    description: step.description ?? null,
    condition: step.condition ?? null,
    action: step.action ?? null,
    position: typeof step.position === "number" ? step.position : index,
  }));

  const alreadyHasFormGate = normalized.some((step) => {
    const condition = parseJsonValue<WorkflowConditionConfig>(step.condition);
    return step.type === "condition" && condition?.field === "formId";
  });

  if (alreadyHasFormGate) {
    return normalized;
  }

  return [buildWorkflowFormTriggerStep(formId, 0), ...normalized.map((step, index) => ({ ...step, position: index + 1 }))];
}

export function evaluateCondition(config: WorkflowConditionConfig | null | undefined, context: WorkflowExecutionContext): boolean {
  if (!config) {
    return true;
  }

  const actualValue = context.values[config.field] ?? context.submission[config.field] ?? (config.field === "formId" ? context.formId : undefined) ?? (config.field === "requestStatus" ? context.requestStatus : undefined) ?? (config.field === "requestTitle" ? context.requestTitle : undefined) ?? "";

  const actual = String(actualValue ?? "").trim();
  const expected = String(config.value ?? "").trim();

  if (config.operator === "equals") {
    return actual.toLowerCase() === expected.toLowerCase();
  }

  if (config.operator === "not_equals") {
    return actual.toLowerCase() !== expected.toLowerCase();
  }

  if (config.operator === "contains") {
    return actual.toLowerCase().includes(expected.toLowerCase());
  }

  if (config.operator === "greater_than") {
    const actualNumber = Number(actual);
    const expectedNumber = Number(expected);
    if (Number.isNaN(actualNumber) || Number.isNaN(expectedNumber)) {
      return false;
    }
    return actualNumber > expectedNumber;
  }

  if (config.operator === "less_than") {
    const actualNumber = Number(actual);
    const expectedNumber = Number(expected);
    if (Number.isNaN(actualNumber) || Number.isNaN(expectedNumber)) {
      return false;
    }
    return actualNumber < expectedNumber;
  }

  return false;
}

export function buildExecutionContext(request: {
  id: string;
  workspaceId: string;
  formId?: string | null;
  title: string;
  status: string;
  userId?: string | null;
  form?: { id?: string; name?: string } | null;
  activities?: Array<{ type?: string; message?: string | null }>;
}): WorkflowExecutionContext {
  const submission: Record<string, string> = {};

  for (const activity of request.activities ?? []) {
    if (activity.type !== "FORM_SUBMITTED" || !activity.message) {
      continue;
    }

    try {
      const parsed = JSON.parse(activity.message) as Record<string, string>;
      Object.assign(submission, parsed);
    } catch {
      // Ignore malformed submission payloads safely.
    }
  }

  return {
    workspaceId: request.workspaceId,
    formId: request.formId ?? request.form?.id ?? null,
    formName: request.form?.name ?? null,
    requestId: request.id,
    requestStatus: request.status,
    requestTitle: request.title,
    requesterId: request.userId ?? null,
    submission,
    values: { ...submission, formId: request.formId ?? request.form?.id ?? "" },
  };
}

export function executeWorkflowAction(
  actionConfig: WorkflowActionConfig | null | undefined,
  request: { id: string; workspaceId: string; title: string; status: string; assigneeId?: string | null; form?: { id?: string; name?: string } | null },
  memberOptions: Array<{ id: string; userId: string; role?: string | null; user?: { id?: string; name?: string | null; email?: string | null } }> = [],
): { ok: boolean; message: string; status?: string; assigneeId?: string | null } {
  if (!actionConfig) {
    return { ok: false, message: "No action configuration was supplied." };
  }

  if (actionConfig.actionType === "ASSIGN_MEMBER") {
    const member = memberOptions.find((candidate) => candidate.id === actionConfig.memberId || candidate.userId === actionConfig.memberId);
    if (!member) {
      return { ok: false, message: "The selected workspace member could not be found." };
    }
    return { ok: true, message: `Assigned the request to ${member.user?.name ?? member.userId}.`, assigneeId: member.id };
  }

  if (actionConfig.actionType === "CHANGE_STATUS") {
    const status = normalizeRequestStatus(actionConfig.status ?? "NEW");
    return { ok: true, message: `Updated the request status to ${status}.`, status };
  }

  if (actionConfig.actionType === "CREATE_TASK") {
    const title = (actionConfig.title || "Follow-up task").trim();
    return { ok: true, message: `Created task: ${title}` };
  }

  if (actionConfig.actionType === "SEND_EMAIL") {
    return { ok: true, message: `Queued email notification for ${actionConfig.email ?? "the request owner"}.` };
  }

  if (actionConfig.actionType === "ADD_NOTE") {
    return { ok: true, message: actionConfig.message || "Added an internal note." };
  }

  return { ok: false, message: `Unsupported workflow action: ${actionConfig.actionType}` };
}

export async function parseWorkflowToggleRequest(request: Request): Promise<{ enabled: boolean }> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const body = (await request.json()) as { enabled?: boolean };
    return { enabled: Boolean(body.enabled) };
  }

  const formData = await request.formData();
  const enabledValue = formData.get("enabled");
  const valueAsString = typeof enabledValue === "string" ? enabledValue.trim().toLowerCase() : "";
  const nextEnabled = valueAsString === "true" || valueAsString === "1" || valueAsString === "yes";

  return { enabled: nextEnabled };
}

export function shouldContinueWorkflowStep(step: WorkflowEngineStep, context: WorkflowExecutionContext, allowExecution: boolean): boolean {
  if (step.type === "condition") {
    const condition = parseJsonValue<WorkflowConditionConfig>(step.condition);
    if (condition && condition.field === "formId") {
      return evaluateCondition(condition, context) && allowExecution;
    }

    if (!allowExecution) {
      return false;
    }

    return evaluateCondition(condition, context);
  }

  return allowExecution;
}
