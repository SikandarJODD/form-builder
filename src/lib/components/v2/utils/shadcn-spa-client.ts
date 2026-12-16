import type { FieldRow, InputTypeV2, SchemaType } from '../state/form-v2.svelte';
import { getLocationKeys } from './field-code-utils.ts';
import { renderShadcnFields } from './shadcn-remote-client.ts';

const zodValidation = {
  import: "import type { z } from 'zod';",
  outputType: 'z.output<typeof schema>',
  parse: 'schema.safeParse(values)',
  failed: '!result.success',
  issues: 'result.error.issues',
  key: 'issue.path[0]',
  value: 'result.data',
};

const validation = {
  zod: zodValidation,
  zod3: {
    ...zodValidation,
    import: "import type { z } from 'zod/v3';",
  },
  valibot: {
    import: "import * as v from 'valibot';",
    outputType: 'v.InferOutput<typeof schema>',
    parse: 'v.safeParse(schema, values)',
    failed: '!result.success',
    issues: 'result.issues',
    key: 'issue.path?.[0]?.key',
    value: 'result.output',
  },
  arktype: {
    import: "import { type } from 'arktype';",
    outputType: 'typeof schema.infer',
    parse: 'schema(values)',
    failed: 'result instanceof type.errors',
    issues: 'result',
    key: 'issue.path[0]',
    value: 'result',
  },
} satisfies Record<SchemaType, Record<string, string>>;

export function generateShadcnSpaClient(rows: FieldRow[], components: ReadonlySet<string>, schemaType: SchemaType): string {
  const fields = rows.flatMap((row) => row.fields).filter((field) => field.category !== 'display');
  const { imports, markup } = renderShadcnFields(rows, components, true);
  const validator = validation[schemaType];
  const controlState = fields.flatMap(getControlState);
  const submittedFields = fields.filter((field) => !field.disabled);
  const values = submittedFields.flatMap(getSubmittedValues);
  const hasNumbers = submittedFields.some((field) => field.type === 'number' || field.type === 'slider');
  const formData = values.length ? `    const formData = new FormData(event.currentTarget);\n` : '';
  const numberReader = hasNumbers ? `    function getNumber(name: string) {
      const value = formData.get(name);
      return typeof value === 'string' && value !== '' ? Number(value) : undefined;
    }
\n` : '';
  const rawValues = values.length ? `{\n${values.map((value) => `      ${value},`).join('\n')}\n    }` : '{}';

  return `<script lang="ts">
  ${validator.import}
  import { schema } from './schema';
  import * as Field from '$lib/components/ui/field/index.ts';
  import { Button } from '$lib/components/ui/button/index.ts';${imports.length ? '\n  ' + imports.join('\n  ') : ''}

  type FormValues = ${validator.outputType};
  let { onSubmit }: { onSubmit?: (values: FormValues) => void | Promise<void> } = $props();

  let errors = $state<Record<string, string>>({});
  let loading = $state(false);
  let successMessage = $state('');
  let formError = $state('');${controlState.length ? '\n  ' + controlState.join('\n  ') : ''}

  async function handleSubmit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    if (loading) return;

    errors = {};
    successMessage = '';
    formError = '';

${formData}${numberReader}    const values = ${rawValues};
    const result = ${validator.parse};

    if (${validator.failed}) {
      for (const issue of ${validator.issues}) {
        const field = ${validator.key};
        if (typeof field === 'string') {
          errors[field] ??= issue.message;
        } else {
          formError ||= issue.message;
        }
      }
      return;
    }

    if (!onSubmit) {
      successMessage = 'Form validated successfully.';
      return;
    }

    loading = true;
    try {
      await onSubmit(${validator.value});
      successMessage = 'Form submitted successfully.';
    } catch {
      formError = 'Could not submit the form. Please try again.';
    } finally {
      loading = false;
    }
  }
</script>

<form onsubmit={handleSubmit} novalidate class="space-y-4">
  <Field.Group>
${markup}
  </Field.Group>

  <Button type="submit" disabled={loading}>
    {loading ? 'Submitting…' : 'Submit'}
  </Button>

  {#if formError}
    <Field.Error>{formError}</Field.Error>
  {/if}
  {#if successMessage}
    <p role="status" class="text-sm">{successMessage}</p>
  {/if}
</form>`;
}

function getControlState({ type, named_id: name = 'field', min, multiple }: InputTypeV2): string[] {
  switch (type) {
    case 'tags-input':
      return [`let tags_${name} = $state<string[]>([]);`];
    case 'slider':
      return [`let value_${name} = $state(${Number.isFinite(min) ? min : 0});`];
    case 'select':
    case 'combobox': {
      const initialValue = multiple ? '$state<string[]>([])' : "$state('')";
      const state = [`let value_${name} = ${initialValue};`];
      if (type === 'combobox' && !multiple) state.push(`let open_${name} = $state(false);`);
      return state;
    }
    default:
      return [];
  }
}

function getSubmittedValues(field: InputTypeV2): string[] {
  const { type, named_id: name = 'field', multiple } = field;
  const key = JSON.stringify(name);
  if (type === 'location-input') {
    return getLocationKeys(field).map((part) => `${part}: formData.get(${JSON.stringify(part)}) ?? undefined`);
  }
  if (type === 'boolean') return [`${name}: formData.has(${key})`];
  if (type === 'number' || type === 'slider') return [`${name}: getNumber(${key})`];
  if (type === 'file') return [`${name}: formData.getAll(${key}).filter((file) => file instanceof File && file.name !== '')`];
  if (type === 'tags-input' || ((type === 'select' || type === 'combobox') && multiple)) {
    return [`${name}: formData.getAll(${key}).filter((value) => typeof value === 'string' && value !== '')`];
  }
  return [`${name}: formData.get(${key}) ?? undefined`];
}
