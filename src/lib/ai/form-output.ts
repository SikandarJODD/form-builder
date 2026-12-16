import { availableFields, displayElements, type InputType } from "#lib/form-field.ts";
import type { FieldRow } from "#lib/components/v2/state/form-v2.svelte.ts";
import { z } from "zod";

const fields = new Map<string, InputType>([
  ...availableFields.map((field) => [field.category, field] as const),
  ...displayElements.map((field) => [field.type, field] as const),
]);

const fieldSchema = z.object({
  kind: z.enum([...fields.keys()]),
  id: z.string().trim().max(80).nullish().describe("Short field name in snake_case, such as full_name."),
  label: z.string().trim().max(80).describe("Visible label or heading. Empty for a separator."),
  description: z.string().trim().max(200).nullish().describe("Optional help text."),
  placeholder: z.string().trim().max(100).nullish(),
  required: z.boolean().nullish().describe("Defaults to true."),
  options: z.array(z.string().trim().max(80)).max(12).nullish().describe("Choice labels for select, radio or combobox."),
  multiple: z.boolean().nullish().describe("Allow multiple choices for select or combobox."),
  min: z.number().nullish().describe("Minimum for a number or slider field."),
  max: z.number().nullish().describe("Maximum for a number or slider field."),
});

const generatedRows = z.array(z.object({
  fields: z.array(fieldSchema).min(1).max(2),
})).max(20);

export const draftRows = z.array(z.object({
  fields: z.array(z.object({
    id: z.string(),
    kind: z.string(),
    name: z.string().optional(),
    label: z.string().optional(),
    description: z.string().optional(),
    placeholder: z.string().optional(),
    options: z.array(z.string()).optional(),
    required: z.boolean().optional(),
    multiple: z.boolean().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
  })),
}));

const contentEdit = z.object({
  id: z.string().trim().min(1).describe("The exact id of a field in the current form."),
  label: fieldSchema.shape.label.nullish(),
  description: fieldSchema.shape.description,
  placeholder: fieldSchema.shape.placeholder,
  options: z.array(z.string().trim().min(1).max(80)).nullish()
    .describe("Replacement choice labels in their current order. Keep the same number of choices."),
});

export const formOutput = z.object({
  rows: generatedRows.describe("Complete layout for a new form or an explicitly requested structural change. Empty for copy edits."),
  edits: z.array(contentEdit).nullish().describe("Copy edits for existing fields. Omit when returning rows."),
  message: z.string().trim().min(1).max(200).describe("One short sentence for the user."),
});

type GeneratedRows = z.infer<typeof generatedRows>;
type ContentEdit = z.infer<typeof contentEdit>;

// Request-local IDs also cover imported fields with missing or duplicate IDs.
function draftFieldId(rowIndex: number, fieldIndex: number) {
  return `field_${rowIndex + 1}_${fieldIndex + 1}`;
}

export function toFormDraft(rows: FieldRow[]): z.infer<typeof draftRows> {
  return rows.map((row, rowIndex) => ({
    fields: row.fields.map((field, fieldIndex) => ({
      id: draftFieldId(rowIndex, fieldIndex),
      kind: field.category === "display" ? field.type : field.category,
      name: field.named_id,
      label: field.label,
      description: field.description,
      placeholder: field.placeholder,
      options: field.options?.length ? field.options.map((option) => option.label) : undefined,
      required: field.required,
      multiple: field.multiple,
      min: field.min,
      max: field.max,
    })),
  }));
}

export function applyContentEdits(rows: FieldRow[], edits: ContentEdit[]): FieldRow[] {
  const editsById = new Map(edits.map((edit) => [edit.id, edit]));

  return rows.map((row, rowIndex) => ({
    ...row,
    fields: row.fields.map((field, fieldIndex) => {
      const edit = editsById.get(draftFieldId(rowIndex, fieldIndex));
      if (!edit || field.type === "separator") return field;

      const labels = edit.options;
      return {
        ...field,
        label: edit.label ?? field.label,
        description: edit.description ?? field.description,
        placeholder: edit.placeholder ?? field.placeholder,
        options: labels && field.options?.length === labels.length
          ? field.options.map((option, index) => ({ ...option, label: labels[index] }))
          : field.options,
      };
    }),
  }));
}

function fieldSlug(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{Mark}/gu, "")
    .replace(/[^a-z0-9]+/g, "_")
    .slice(0, 48)
    .replace(/^_|_$/g, "");
}

export function toBuilderRows(draft: GeneratedRows): FieldRow[] {
  const usedNames = new Set<string>();
  return draft.map((row) => {
    const id = crypto.randomUUID();

    return {
      id,
      fields: row.fields.map((field, index) => {
        const base = fields.get(field.kind)!;
        const label = field.label || base.label;
        const kindSlug = fieldSlug(field.kind);
        const slug = base.category === "display"
          ? kindSlug
          : fieldSlug(field.id ?? "") || fieldSlug(label ?? "") || kindSlug;
        const baseName = /^[a-z]/.test(slug) && !(slug in Object.prototype)
          ? slug
          : `field_${slug}`;
        let name = baseName;
        for (let suffix = 2; usedNames.has(name); suffix++) {
          name = `${baseName}_${suffix}`;
        }
        usedNames.add(name);
        const hasChoices = ["select", "radio", "combobox"].includes(field.kind);
        const hasRange = field.kind === "number" || field.kind === "slider";
        const min = (hasRange ? field.min : null) ?? base.min;
        const max = (hasRange ? field.max : null) ?? base.max;
        const validRange = min === undefined || max === undefined || min < max;

        return {
          ...base,
          id: crypto.randomUUID(),
          rowId: id,
          named_id: name,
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
