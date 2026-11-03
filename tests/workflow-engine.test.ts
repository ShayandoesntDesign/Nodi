import { describe, expect, it } from "vitest";

import { buildWorkflowFormTriggerStep, evaluateCondition, executeWorkflowAction, getWorkflowFormId, normalizeWorkflowSteps, parseWorkflowToggleRequest } from "../src/lib/workflow";

describe("workflow engine", () => {
  it("evaluates deterministic condition operators", () => {
    const context = {
      workspaceId: "workspace_1",
      formId: "form_1",
      requestId: "request_1",
      requestStatus: "NEW",
      requestTitle: "Budget request",
      submission: { email: "ops@example.com", budget: "7500" },
      values: { formId: "form_1", email: "ops@example.com", budget: "7500" },
    };

    expect(evaluateCondition({ field: "requestStatus", operator: "equals", value: "NEW" }, context)).toBe(true);
    expect(evaluateCondition({ field: "email", operator: "contains", value: "example" }, context)).toBe(true);
    expect(evaluateCondition({ field: "budget", operator: "greater_than", value: "5000" }, context)).toBe(true);
    expect(evaluateCondition({ field: "budget", operator: "less_than", value: "1000" }, context)).toBe(false);
    expect(evaluateCondition({ field: "formId", operator: "not_equals", value: "other_form" }, context)).toBe(true);
  });

  it("adds the selected form as an explicit trigger condition", () => {
    const steps = normalizeWorkflowSteps("form_42", [{ name: "Assign owner", type: "action", action: JSON.stringify({ actionType: "ASSIGN_MEMBER", memberId: "member_1" }) }]);
    expect(steps[0].condition).toContain("form_42");
    expect(steps[0].type).toBe("condition");
  });

  it("supports the core workflow action types", () => {
    const assign = executeWorkflowAction({ actionType: "ASSIGN_MEMBER", memberId: "member_1" }, { id: "request_1", workspaceId: "workspace_1", title: "Follow-up", status: "NEW" }, [{ id: "member_1", userId: "user_1", user: { id: "user_1", name: "Dana", email: "dana@example.com" } }]);
    const statusChange = executeWorkflowAction({ actionType: "CHANGE_STATUS", status: "IN_PROGRESS" }, { id: "request_1", workspaceId: "workspace_1", title: "Follow-up", status: "NEW" });
    const taskCreate = executeWorkflowAction({ actionType: "CREATE_TASK", title: "Review request" }, { id: "request_1", workspaceId: "workspace_1", title: "Follow-up", status: "NEW" });

    expect(assign.ok).toBe(true);
    expect(statusChange.ok).toBe(true);
    expect(statusChange.status).toBe("IN_PROGRESS");
    expect(taskCreate.ok).toBe(true);
    expect(buildWorkflowFormTriggerStep("form_7").condition).toContain("form_7");
  });

  it("accepts workflow toggle payloads from both JSON and form submissions", async () => {
    const jsonRequest = new Request("http://localhost/api/workflows/abc/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: true }),
    });

    const formRequest = new Request("http://localhost/api/workflows/abc/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "enabled=false",
    });

    await expect(parseWorkflowToggleRequest(jsonRequest)).resolves.toEqual({ enabled: true });
    await expect(parseWorkflowToggleRequest(formRequest)).resolves.toEqual({ enabled: false });
  });

  it("resolves the form id from the persisted trigger condition even when description is plain text", () => {
    const workflow = {
      description: "Review workflow",
      steps: [
        {
          type: "condition",
          condition: JSON.stringify({ field: "formId", operator: "equals", value: "form_88" }),
        },
      ],
    };

    expect(getWorkflowFormId(workflow)).toBe("form_88");
  });
});
