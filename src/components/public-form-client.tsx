"use client";

import { useState } from "react";

import { parseFieldOptions } from "@/lib/form-submission";

type FormField = {
  id: string;
  label: string;
  type: string;
  required: boolean;
  description?: string | null;
  config?: string | null;
};

type PublicFormProps = {
  form: {
    id: string;
    name: string;
    description?: string | null;
    publicId: string;
    fields: FormField[];
  };
};

export function PublicFormClient({ form }: PublicFormProps) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [requestId, setRequestId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch(`/api/forms/${form.publicId}/submit`, {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as { error?: string; requestId?: string; message?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Unable to submit this form.");
      }

      setRequestId(data.requestId ?? null);
      setSuccess(data.message ?? "Your submission has been recorded. Thanks for reaching out.");
      event.currentTarget.reset();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Something went wrong while submitting the form.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_20px_45px_rgba(15,23,42,0.08)] sm:p-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Public form</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">{form.name}</h1>
        {form.description ? <p className="mt-3 text-base leading-7 text-slate-600">{form.description}</p> : null}
      </div>

      {success ? (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
          <p className="font-medium">{success}</p>
          {requestId ? <p className="mt-1 text-sm">Request reference: {requestId}</p> : null}
        </div>
      ) : null}

      {error ? (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-5">
        {form.fields.map((field) => {
          const options = parseFieldOptions(field.config);

          return (
            <div key={field.id} className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                {field.label}
                {field.required ? <span className="ml-1 text-rose-500">*</span> : null}
              </label>

              {field.description ? <p className="text-xs text-slate-500">{field.description}</p> : null}

              {field.type === "long_text" ? (
                <textarea
                  name={field.id}
                  required={field.required}
                  rows={5}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:bg-white"
                />
              ) : field.type === "select" ? (
                <select
                  name={field.id}
                  required={field.required}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:bg-white"
                >
                  <option value="">Select an option</option>
                  {options.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type === "email" ? "email" : field.type === "number" ? "number" : field.type === "phone" ? "tel" : "text"}
                  name={field.id}
                  required={field.required}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 outline-none transition focus:border-emerald-500 focus:bg-white"
                />
              )}
            </div>
          );
        })}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl bg-slate-900 px-4 py-3 font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSubmitting ? "Submitting..." : "Submit form"}
        </button>
      </form>
    </div>
  );
}
