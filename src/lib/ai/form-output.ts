import { availableFields, displayElements, type InputType } from "#lib/form-field.ts";
import type { FieldRow } from "#lib/components/v2/state/form-v2.svelte.ts";
import { z } from "zod";

const fields = new Map<string, InputType>([
  ...availableFields.map((field) => [field.category, field] as const),
  ...displayElements.map((field) => [field.type, field] as const),
]);

const fieldSchema = z.object({
  kind: z.enum([...fields.keys()]),
  label: z.string().trim().max(80).describe("Visible label or heading. Empty for a separator."),
  description: z.string().trim().max(200).nullish().describe("Optional help text."),
  placeholder: z.string().trim().max(100).nullish(),
  required: z.boolean().nullish().describe("Defaults to true."),
  options: z.array(z.string().trim().max(80)).max(12).nullish().describe("Choice labels for select, radio or combobox."),
  multiple: z.boolean().nullish().describe("Allow multiple choices for select or combobox."),
  min: z.number().nullish().describe("Minimum for a number or slider field."),
  max: z.number().nullish().describe("Maximum for a number or slider field."),
});

export const draftRows = z.array(z.object({
  fields: z.array(fieldSchema).min(1).max(2),
})).max(20);

export const formOutput = z.object({
  rows: draftRows.describe("Complete form layout. Empty if the request cannot produce a form."),
  message: z.string().trim().min(1).max(200).describe("One short sentence for the user."),
});

export type FormDraft = z.infer<typeof draftRows>;

export function toBuilderRows(draft: FormDraft): FieldRow[] {
  let fieldIndex = 0;
  return draft.map((row) => {
    const id = crypto.randomUUID();

    return {
      id,
      fields: row.fields.map((field, index) => {
        const base = fields.get(field.kind)!;
        const label = field.label || base.label;
        const slug = (label || field.kind)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_|_$/g, "")
          .slice(0, 48);
        const hasChoices = ["select", "radio", "combobox"].includes(field.kind);
        const hasRange = field.kind === "number" || field.kind === "slider";
        const min = (hasRange ? field.min : null) ?? base.min;
        const max = (hasRange ? field.max : null) ?? base.max;
        const validRange = min === undefined || max === undefined || min < max;

        return {
          ...base,
          id: crypto.randomUUID(),
          rowId: id,
          named_id: `field_${++fieldIndex}_${slug || "value"}`,
          position: row.fields.length === 1 ? "full" : index === 0 ? "left" : "right",
          expanded: false,
          label,
          description: field.description ?? "",
          placeholder: field.placeholder ?? base.placeholder,
          required: base.category !== "display" && (field.required ?? true),
          multiple: (field.kind === "select" || field.kind === "combobox") && (field.multiple ?? false),
          min: validRange ? min : base.min,
          max: validRange ? max : base.max,
          options: hasChoices ? [...new Set(field.options)].filter(Boolean).map((option) => ({
            id: crypto.randomUUID(),
            label: option,
            value: option,
          })) : undefined,
        };
      }),
    };
  });
}
