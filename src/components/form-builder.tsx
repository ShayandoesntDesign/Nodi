"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { buildFieldConfigFromOptions, createBlankField, type FormFieldDraft } from "@/lib/form-submission";

type FormRecord = {
  id?: string;
  name: string;
  description?: string | null;
  publicId?: string;
  status?: string;
  fields: FormFieldDraft[];
};

type FormBuilderProps = {
  workspaceId: string;
  form?: FormRecord;
};

function getSelectOptionText(config?: string) {
  if (!config) {
    return "";
  }

  try {
    const parsed = JSON.parse(config) as { options?: string[] };
    return Array.isArray(parsed.options) ? parsed.options.join("\n") : "";
  } catch {
    return "";
  }
}

function getSelectOptionsFromConfig(config?: string) {
  const text = getSelectOptionText(config);
  return text ? text.split("\n").map((option) => option.trim()).filter(Boolean) : [];
}

export function FormBuilder({ workspaceId, form }: FormBuilderProps) {
  const router = useRouter();
  const [name, setName] = useState(form?.name ?? "Untitled form");
  const [description, setDescription] = useState(form?.description ?? "");
  const [fields, setFields] = useState<FormFieldDraft[]>(form?.fields ?? [createBlankField(0)]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  function updateField(fieldId: string, updates: Partial<FormFieldDraft>) {
    setFields((currentFields) =>
      currentFields.map((field) => (field.id === fieldId ? { ...field, ...updates } : field)),
    );
  }

  function handleAddField() {
    setFields((currentFields) => [...currentFields, createBlankField(currentFields.length)]);
  }

  function handleRemoveField(fieldId: string) {
    setFields((currentFields) => currentFields.filter((field) => field.id !== fieldId));
  }

  function handleMoveField(fieldId: string, direction: "up" | "down") {
    setFields((currentFields) => {
      const index = currentFields.findIndex((field) => field.id === fieldId);
      const nextIndex = direction === "up" ? index - 1 : index + 1;

      if (index < 0 || nextIndex < 0 || nextIndex >= currentFields.length) {
        return currentFields;
      }

      const reordered = [...currentFields];
      const [item] = reordered.splice(index, 1);
      reordered.splice(nextIndex, 0, item);
      return reordered.map((field, position) => ({ ...field, position }));
    });
  }

  async function saveForm(status: "DRAFT" | "PUBLISHED") {
    setError("");
    setIsSaving(true);

    try {
      const payload = {
        workspaceId,
        name,
        description,
        status,
        fields: fields.map((field, index) => ({
          ...field,
          position: index,
          config: field.type === "select" ? buildFieldConfigFromOptions(getSelectOptionsFromConfig(field.config)) : "",
          label: field.label.trim() || `Field ${index + 1}`,
        })),
      };

      const url = form?.id ? `/api/forms/${form.id}` : "/api/forms";
      const response = await fetch(url, {
        method: form?.id ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as { error?: string; formId?: string; form?: { publicId?: string } };
      if (!response.ok) {
        throw new Error(data.error ?? "Unable to save this form.");
      }

      if (status === "PUBLISHED") {
        router.push(`/f/${data.form?.publicId ?? form?.publicId}`);
        return;
      }

      if (!form?.id && data.formId) {
        router.push(`/forms/${data.formId}`);
      }
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Something went wrong while saving the form.");
    } finally {
      setIsSaving(false);
    }
  }

  async function publishForm() {
    if (!form?.id) {
      return saveForm("PUBLISHED");
    }

    setError("");
    setIsSaving(true);

    try {
      const response = await fetch(`/api/forms/${form.id}/publish`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ workspaceId }),
      });

      const data = (await response.json()) as { error?: string; publicId?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Unable to publish this form.");
      }

      router.push(`/f/${data.publicId ?? form.publicId}`);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Something went wrong while publishing the form.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Form setup</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">{form ? "Edit form" : "Create form"}</h2>
          </div>
          <button
            type="button"
            onClick={() => saveForm("DRAFT")}
            disabled={isSaving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Saving..." : "Save draft"}
          </button>
        </div>

        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Form name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:bg-white"
              placeholder="Service request form"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Description</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:bg-white"
              placeholder="Describe what this intake form should capture."
            />
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 className="text-xl font-semibold text-slate-900">Fields</h3>
          <button
            type="button"
            onClick={handleAddField}
            className="rounded-xl bg-slate-900 px-3.5 py-2 font-medium text-white transition hover:bg-slate-700"
          >
            Add field
          </button>
        </div>

        <div className="space-y-4">
          {fields.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
              No fields yet. Add one to start collecting intake information.
            </div>
          ) : null}

          {fields.map((field, index) => (
            <div key={field.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Field {index + 1}
                </span>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => handleMoveField(field.id, "up")} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700">↑</button>
                  <button type="button" onClick={() => handleMoveField(field.id, "down")} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700">↓</button>
                  <button type="button" onClick={() => handleRemoveField(field.id)} className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700">Remove</button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block md:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Label</span>
                  <input
                    value={field.label}
                    onChange={(event) => updateField(field.id, { label: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Type</span>
                  <select
                    value={field.type}
                    onChange={(event) => updateField(field.id, { type: event.target.value as FormFieldDraft["type"] })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                  >
                    <option value="short_text">Short text</option>
                    <option value="long_text">Long text</option>
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                    <option value="number">Number</option>
                    <option value="select">Select</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Required</span>
                  <div className="flex h-[46px] items-center rounded-xl border border-slate-200 bg-white px-3">
                    <input
                      checked={field.required}
                      onChange={(event) => updateField(field.id, { required: event.target.checked })}
                      type="checkbox"
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="ml-2 text-sm text-slate-700">Required field</span>
                  </div>
                </label>

                <label className="block md:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Helper text</span>
                  <input
                    value={field.description}
                    onChange={(event) => updateField(field.id, { description: event.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                    placeholder="Optional guidance for the person filling this out."
                  />
                </label>

                {field.type === "select" ? (
                  <label className="block md:col-span-2">
                    <span className="mb-2 block text-sm font-medium text-slate-700">Options</span>
                    <textarea
                      value={getSelectOptionText(field.config)}
                      onChange={(event) => {
                        const nextOptions = event.target.value.split("\n").map((option) => option.trim()).filter(Boolean);
                        updateField(field.id, {
                          config: buildFieldConfigFromOptions(nextOptions),
                        });
                      }}
                      rows={3}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none transition focus:border-emerald-500"
                      placeholder="Option one\nOption two"
                    />
                  </label>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        {error ? (
          <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => saveForm("DRAFT")}
            disabled={isSaving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:border-slate-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Save as draft
          </button>
          <button
            type="button"
            onClick={publishForm}
            disabled={isSaving || fields.length === 0}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 font-medium text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Working..." : "Publish form"}
          </button>
        </div>
      </div>
    </div>
  );
}
