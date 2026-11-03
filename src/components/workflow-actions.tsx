"use client";

import { useRouter } from "next/navigation";

export function WorkflowActions({ workflowId, workflowName }: { workflowId: string; workflowName: string }) {
  const router = useRouter();

  const handleDelete = async () => {
    const confirmed = window.confirm(`Delete "${workflowName}"? This cannot be undone.`);
    if (!confirmed) {
      return;
    }

    const response = await fetch(`/api/workflows/${workflowId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      window.alert(payload.error ?? "Unable to delete this workflow.");
      return;
    }

    router.push("/workflows");
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 font-medium text-rose-700 transition hover:bg-rose-100"
    >
      Delete workflow
    </button>
  );
}
