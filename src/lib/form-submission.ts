export const FORM_FIELD_TYPES = [
  "short_text",
  "long_text",
  "email",
  "phone",
  "number",
  "select",
] as const;

export type FormFieldType = (typeof FORM_FIELD_TYPES)[number];

export type FormFieldDraft = {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  description: string;
  config: string;
  position: number;
};

export function createBlankField(position: number): FormFieldDraft {
  return {
    id: `field_${Math.random().toString(36).slice(2, 10)}`,
    label: "Untitled field",
    type: "short_text",
    required: false,
    description: "",
    config: JSON.stringify({ options: [] }),
    position,
  };
}

export function parseFieldOptions(config?: string | null): string[] {
  if (!config) {
    return [];
  }

  try {
    const parsed = JSON.parse(config) as { options?: string[] };
    if (Array.isArray(parsed.options)) {
      return parsed.options.map((option) => String(option).trim()).filter(Boolean);
    }
  } catch {
    // Ignore malformed config and fall back to empty options.
  }

  return [];
}

export function buildFieldConfigFromOptions(options: string[]): string {
  return JSON.stringify({
    options: options.map((option) => option.trim()).filter(Boolean),
  });
}

export function validateFieldValue(
  field: { label: string; type: string; required: boolean; config?: string | null },
  rawValue: FormDataEntryValue | string | null | undefined,
): { isValid: boolean; value: string; error?: string } {
  const value = String(rawValue ?? "").trim();

  if (!value && field.required) {
    return {
      isValid: false,
      value: "",
      error: `${field.label || "This field"} is required.`,
    };
  }

  if (!value) {
    return { isValid: true, value: "" };
  }

  if (field.type === "email") {
    const matches = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    if (!matches) {
      return { isValid: false, value, error: `${field.label} must be a valid email address.` };
    }
  }

  if (field.type === "phone") {
    const cleaned = value.replace(/[^\d+()\-\s]/g, "");
    if (cleaned.length < 7) {
      return { isValid: false, value, error: `${field.label} must be a valid phone number.` };
    }
  }

  if (field.type === "number") {
    if (!/^[-+]?\d*(?:\.\d+)?$/.test(value)) {
      return { isValid: false, value, error: `${field.label} must be a valid number.` };
    }
  }

  if (field.type === "select") {
    const options = parseFieldOptions(field.config);
    if (options.length > 0 && !options.includes(value)) {
      return { isValid: false, value, error: `${field.label} must be one of the available choices.` };
    }
  }

  return { isValid: true, value };
}

export function buildSubmissionTitle(formName: string, values: Record<string, string>): string {
  const firstNonEmptyValue = Object.values(values).find((value) => value && value.trim().length > 0);

  if (firstNonEmptyValue) {
    return `${formName}: ${firstNonEmptyValue.slice(0, 60)}`;
  }

  return formName;
}
