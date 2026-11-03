"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { parseJsonValue, type WorkflowActionType, type WorkflowOperator } from "@/lib/workflow";

type WorkflowForm = {
  id: string;
  name: string;
  description?: string | null;
  trigger?: string;
  active?: boolean;
  formId?: string | null;
  steps?: Array<{
    id?: string;
    name?: string | null;
    type?: string | null;
    description?: string | null;
    condition?: string | null;
    action?: string | null;
    position?: number;
  }>;
};

type FormOption = {
  id: string;
  name: string;
  status?: string | null;
};

type StepDraft = {
  id: string;
  name: string;
  type: "condition" | "action";
  field: string;
  operator: WorkflowOperator;
  value: string;
  actionType: WorkflowActionType;
  description: string;
  memberId: string;
  status: string;
  title: string;
  assigneeId: string;
  dueDate: string;
  email: string;
  message: string;
};

function makeStepDraft(overrides?: Partial<StepDraft>): StepDraft {
  return {
    id: crypto.randomUUID(),
    name: "Step",
    type: "action",
    field: "requestStatus",
    operator: "equals",
    value: "NEW",
    actionType: "CHANGE_STATUS",
    description: "",
    memberId: "",
    status: "NEW",
    title: "Follow-up task",
    assigneeId: "",
    dueDate: "",
    email: "",
    message: "",
    ...overrides,
  };
}

function hydrateStep(step: NonNullable<WorkflowForm["steps"]>[number]): StepDraft {
  const condition = parseJsonValue<{ field?: string; operator?: WorkflowOperator; value?: string }>(step.condition);
  const action = parseJsonValue<{ actionType?: WorkflowActionType; memberId?: string; status?: string; title?: string; description?: string; assigneeId?: string; dueDate?: string; email?: string; message?: string }>(step.action);

  if (step.type === "condition") {
    return makeStepDraft({
      id: step.id ?? crypto.randomUUID(),
      name: step.name ?? "Condition",
      type: "condition",
      field: condition?.field ?? "requestStatus",
      operator: condition?.operator ?? "equals",
      value: condition?.value ?? "NEW",
      description: step.description ?? "",
    });
  }

  return makeStepDraft({
    id: step.id ?? crypto.randomUUID(),
    name: step.name ?? "Action",
    type: "action",
    actionType: action?.actionType ?? "CHANGE_STATUS",
    description: step.description ?? "",
    memberId: action?.memberId ?? "",
    status: action?.status ?? "NEW",
    title: action?.title ?? "Follow-up task",
    assigneeId: action?.assigneeId ?? "",
    dueDate: action?.dueDate ?? "",
    email: action?.email ?? "",
    message: action?.message ?? "",
  });
}

function serializeStep(step: StepDraft) {
  if (step.type === "condition") {
    return {
      name: step.name,
      type: "condition",
      description: step.description,
      condition: JSON.stringify({ field: step.field, operator: step.operator, value: step.value }),
      action: null,
    };
  }

  const payload: Record<string, string> = {
    actionType: step.actionType,
  };

  if (step.actionType === "ASSIGN_MEMBER") payload.memberId = step.memberId;
  if (step.actionType === "CHANGE_STATUS") payload.status = step.status;
  if (step.actionType === "CREATE_TASK") {
    payload.title = step.title;
    payload.description = step.description;
    payload.assigneeId = step.assigneeId;
    payload.dueDate = step.dueDate;
  }
  if (step.actionType === "SEND_EMAIL") {
    payload.email = step.email;
    payload.message = step.message;
  }
  if (step.actionType === "ADD_NOTE") {
    payload.message = step.message;
  }

  return {
    name: step.name,
    type: "action",
    description: step.description,
    condition: null,
    action: JSON.stringify(payload),
  };
}

export function WorkflowBuilder({
  workspaceId,
  forms,
  workflow,
}: {
  workspaceId: string;
  forms: FormOption[];
  workflow?: WorkflowForm;
}) {
  const router = useRouter();
  const [name, setName] = useState(workflow?.name ?? "New workflow");
  const [description, setDescription] = useState(workflow?.description ?? "");
  const [trigger, setTrigger] = useState(workflow?.trigger ?? "NEW_FORM_SUBMISSION");
  const [formId, setFormId] = useState(workflow?.formId ?? forms[0]?.id ?? "");
  const [enabled, setEnabled] = useState(workflow?.active ?? true);
  const [steps, setSteps] = useState<StepDraft[]>(() => {
    if (workflow?.steps && workflow.steps.length > 0) {
      return workflow.steps.map((step) => hydrateStep(step));
    }

    return [
      makeStepDraft({
        name: "Assign owner",
        type: "action",
        actionType: "ASSIGN_MEMBER",
      }),
    ];
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  function updateStep(stepId: string, updater: Partial<StepDraft>) {
    setSteps((currentSteps) =>
      currentSteps.map((step) => (step.id === stepId ? { ...step, ...updater } : step)),
    );
  }

  function addStep() {
    setSteps((currentSteps) => [
      ...currentSteps,
      makeStepDraft({
        name: `Step ${currentSteps.length + 1}`,
        type: "action",
      }),
    ]);
  }

  function removeStep(stepId: string) {
    setSteps((currentSteps) => {
      if (currentSteps.length === 1) {
        return currentSteps;
      }
      return currentSteps.filter((step) => step.id !== stepId);
    });
  }

  function moveStep(stepId: string, direction: "up" | "down") {
    setSteps((currentSteps) => {
      const index = currentSteps.findIndex((step) => step.id === stepId);
      const target = direction === "up" ? index - 1 : index + 1;

      if (index < 0 || target < 0 || target >= currentSteps.length) {
        return currentSteps;
      }

      const reordered = [...currentSteps];
      const [item] = reordered.splice(index, 1);
      reordered.splice(target, 0, item);
      return reordered;
    });
  }

  async function handleSave() {
    setError("");
    setIsSaving(true);

    try {
      const payload = {
        workspaceId,
        name,
        description,
        trigger,
        formId,
        enabled,
        steps: steps.map((step, index) => ({
          ...serializeStep(step),
          position: index,
        })),
      };

      const url = workflow?.id ? `/api/workflows/${workflow.id}` : "/api/workflows";
      const response = await fetch(url, {
        method: workflow?.id ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as { error?: string; workflowId?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Unable to save this workflow.");
      }

      router.push(`/workflows/${data.workflowId ?? workflow?.id}`);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Something went wrong while saving the workflow.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Workflow editor</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">{workflow ? "Edit workflow" : "Create workflow"}</h2>
          </div>
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(event) => setEnabled(event.target.checked)}
            />
            Enabled
          </label>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <label className="block md:col-span-2">
            <span className="mb-2 block text-sm font-medium text-slate-700">Workflow name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:bg-white"
              placeholder="Lead assignment workflow"
            />
          </label>

          <label className="block md:col-span-2">
            <span className="mb-2 block text-sm font-medium text-slate-700">Description</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:bg-white"
              placeholder="Describe the purpose of this workflow."
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Trigger</span>
            <select
              value={trigger}
              onChange={(event) => setTrigger(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:bg-white"
            >
              <option value="NEW_FORM_SUBMISSION">New Form Submission</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Form</span>
            <select
              value={formId}
              onChange={(event) => setFormId(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:bg-white"
            >
              {forms.length === 0 ? <option value="">No forms available</option> : null}
              {forms.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 className="text-xl font-semibold text-slate-900">Steps</h3>
          <button
            type="button"
            onClick={addStep}
            className="rounded-xl bg-slate-900 px-3.5 py-2 font-medium text-white transition hover:bg-slate-700"
          >
            Add step
          </button>
        </div>

        <div className="space-y-4">
          {steps.map((step, index) => (
            <div key={step.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">Step {index + 1}</span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => moveStep(step.id, "up")} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700">↑</button>
                  <button type="button" onClick={() => moveStep(step.id, "down")} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700">↓</button>
                  <button type="button" onClick={() => removeStep(step.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700">Remove</button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block md:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Step name</span>
                  <input
                    value={step.name}
                    onChange={(event) => updateStep(step.id, { name: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Type</span>
                  <select
                    value={step.type}
                    onChange={(event) => updateStep(step.id, { type: event.target.value as "condition" | "action" })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                  >
                    <option value="condition">Condition</option>
                    <option value="action">Action</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Description</span>
                  <input
                    value={step.description}
                    onChange={(event) => updateStep(step.id, { description: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                    placeholder="Optional note"
                  />
                </label>

                {step.type === "condition" ? (
                  <>
                    <label className="block">
                      <span className="mb-2 block text-sm font-medium text-slate-700">Field</span>
                      <input
                        value={step.field}
                        onChange={(event) => updateStep(step.id, { field: event.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                        placeholder="requestStatus"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-sm font-medium text-slate-700">Operator</span>
                      <select
                        value={step.operator}
                        onChange={(event) => updateStep(step.id, { operator: event.target.value as WorkflowOperator })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                      >
                        <option value="equals">equals</option>
                        <option value="not_equals">not equals</option>
                        <option value="contains">contains</option>
                        <option value="greater_than">greater than</option>
                        <option value="less_than">less than</option>
                      </select>
                    </label>

                    <label className="block md:col-span-2">
                      <span className="mb-2 block text-sm font-medium text-slate-700">Value</span>
                      <input
                        value={step.value}
                        onChange={(event) => updateStep(step.id, { value: event.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                        placeholder="NEW"
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label className="block">
                      <span className="mb-2 block text-sm font-medium text-slate-700">Action</span>
                      <select
                        value={step.actionType}
                        onChange={(event) => updateStep(step.id, { actionType: event.target.value as WorkflowActionType })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                      >
                        <option value="ASSIGN_MEMBER">Assign member</option>
                        <option value="CHANGE_STATUS">Change request status</option>
                        <option value="CREATE_TASK">Create task</option>
                        <option value="SEND_EMAIL">Send email / notification</option>
                        <option value="ADD_NOTE">Add internal note</option>
                      </select>
                    </label>

                    {step.actionType === "ASSIGN_MEMBER" ? (
                      <label className="block">
                        <span className="mb-2 block text-sm font-medium text-slate-700">Workspace member</span>
                        <input
                          value={step.memberId}
                          onChange={(event) => updateStep(step.id, { memberId: event.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                          placeholder="Member ID"
                        />
                      </label>
                    ) : null}

                    {step.actionType === "CHANGE_STATUS" ? (
                      <label className="block">
                        <span className="mb-2 block text-sm font-medium text-slate-700">Status</span>
                        <select
                          value={step.status}
                          onChange={(event) => updateStep(step.id, { status: event.target.value })}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                        >
                          <option value="NEW">NEW</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="WAITING">WAITING</option>
                          <option value="COMPLETED">COMPLETED</option>
                        </select>
                      </label>
                    ) : null}

                    {step.actionType === "CREATE_TASK" ? (
                      <>
                        <label className="block md:col-span-2">
                          <span className="mb-2 block text-sm font-medium text-slate-700">Task title</span>
                          <input
                            value={step.title}
                            onChange={(event) => updateStep(step.id, { title: event.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                          />
                        </label>

                        <label className="block md:col-span-2">
                          <span className="mb-2 block text-sm font-medium text-slate-700">Task description</span>
                          <textarea
                            value={step.description}
                            onChange={(event) => updateStep(step.id, { description: event.target.value })}
                            rows={2}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                          />
                        </label>

                        <label className="block">
                          <span className="mb-2 block text-sm font-medium text-slate-700">Assignee ID</span>
                          <input
                            value={step.assigneeId}
                            onChange={(event) => updateStep(step.id, { assigneeId: event.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                          />
                        </label>

                        <label className="block">
                          <span className="mb-2 block text-sm font-medium text-slate-700">Due date</span>
                          <input
                            type="date"
                            value={step.dueDate}
                            onChange={(event) => updateStep(step.id, { dueDate: event.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                          />
                        </label>
                      </>
                    ) : null}

                    {step.actionType === "SEND_EMAIL" ? (
                      <>
                        <label className="block">
                          <span className="mb-2 block text-sm font-medium text-slate-700">Email</span>
                          <input
                            value={step.email}
                            onChange={(event) => updateStep(step.id, { email: event.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                          />
                        </label>

                        <label className="block md:col-span-2">
                          <span className="mb-2 block text-sm font-medium text-slate-700">Message</span>
                          <textarea
                            value={step.message}
                            onChange={(event) => updateStep(step.id, { message: event.target.value })}
                            rows={3}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                          />
                        </label>
                      </>
                    ) : null}

                    {step.actionType === "ADD_NOTE" ? (
                      <label className="block md:col-span-2">
                        <span className="mb-2 block text-sm font-medium text-slate-700">Internal note</span>
                        <textarea
                          value={step.message}
                          onChange={(event) => updateStep(step.id, { message: event.target.value })}
                          rows={3}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                        />
                      </label>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {error ? (
          <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
        ) : null}

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !formId}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Saving..." : workflow ? "Update workflow" : "Create workflow"}
          </button>
        </div>
      </div>
    </div>
  );
}
