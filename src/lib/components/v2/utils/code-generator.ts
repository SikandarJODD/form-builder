// V2 Code Generator Utility

import type { InputTypeV2, SchemaType, FieldRow } from '../state/form-v2.svelte';
import type { ModeType } from './export-modes.ts';
import { schemaOptions } from './schema-options.ts';
import { escapeMarkup, getLocationKeys, getOptions } from './field-code-utils.ts';
import { generateShadcnRemoteClient } from './shadcn-remote-client.ts';
import { generateShadcnSpaClient } from './shadcn-spa-client.ts';

export type CodeTab = 'client' | 'server' | 'schema' | 'json' | 'install' | 'structure';
export type ClientServerVariant = 'client' | 'server';
export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun';

const extrasRegistry = 'https://shadcn-svelte-extras.com/r';
const localRegistryOrigin = 'http://localhost:5173';

export interface GeneratedCode {
  schema: string;
  client: string;
  server: string;
  json: string;
  install: string;
  structure: string;
}

// Display elements that don't need Field wrapper
const DISPLAY_TYPES = ['h1', 'h2', 'h3', 'desc', 'separator'];

// Check if field is a display element
const isDisplayElement = (type: string): boolean => DISPLAY_TYPES.includes(type);

// Get adapter names for superforms
const getServerAdapter = (schema: SchemaType): string => {
  if (schema === 'zod') return 'zod4';
  if (schema === 'zod3') return 'zod';
  if (schema === 'valibot') return 'valibot';
  if (schema === 'arktype') return 'standard';
  return 'zod4';
};

const getClientAdapter = (schema: SchemaType): string => {
  if (schema === 'zod') return 'zod4Client';
  if (schema === 'zod3') return 'zodClient';
  if (schema === 'valibot') return 'valibotClient';
  if (schema === 'arktype') return 'standardClient';
  return 'zod4Client';
};

// Get unique component imports needed based on field types
function getUniqueImports(fields: InputTypeV2[]): Set<string> {
  const imports = new Set<string>();

  fields.forEach(field => {
    if (isDisplayElement(field.type)) return;

    switch (field.type) {
      case 'text':
      case 'email':
      case 'password':
      case 'number':
      case 'date-picker':
      case 'file':
      case 'phone':
      case 'location-input':
        imports.add('Input');
        break;
      case 'textarea':
        imports.add('Textarea');
        break;
      case 'boolean':
        if (field.category === 'switch') {
          imports.add('Switch');
        } else {
          imports.add('Checkbox');
        }
        break;
      case 'select':
        imports.add('Select');
        break;
      case 'radio':
        imports.add('RadioGroup');
        break;
      case 'slider':
        imports.add('Slider');
        break;
      case 'input-otp':
        imports.add('InputOTP');
        break;
      case 'combobox':
        imports.add('Combobox');
        break;
      case 'tags-input':
        imports.add('TagsInput');
        break;
    }
  });

  return imports;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Generate Zod schema
function generateZodSchema(fields: InputTypeV2[], mode: ModeType, zod3 = false): string {
  let schema = `import { z } from '${zod3 ? 'zod/v3' : 'zod'}';\n\nexport const schema = z.object({\n`;

  fields.forEach(field => {
    if (field.type === 'h1' || field.type === 'h2' || field.type === 'h3' || field.type === 'desc' || field.type === 'separator') {
      return; // Skip display elements
    }

    const requiredMessage = JSON.stringify(`Please enter your ${field.label?.toLowerCase() || 'value'}.`);
    const isMultiChoice = (field.type === 'select' || field.type === 'combobox') && Boolean(field.multiple);
    const string = (message: string) => zod3
      ? `z.string({ required_error: ${message} })`
      : `z.string({ error: ${message} })`;
    let fieldSchema = string(requiredMessage);

    if (field.type === 'number' || field.type === 'slider') {
      fieldSchema = 'z.number().finite("Please enter a valid number.")';
      if (field.type === 'slider') fieldSchema += `.min(${field.min ?? 0}).max(${field.max ?? 100})`;
    } else if (field.type === 'boolean') {
      fieldSchema = `z.boolean().default(false)${field.required ? '.refine(Boolean, "This field is required.")' : ''}`;
    } else if (field.type === 'email') {
      fieldSchema = `z.string().regex(${emailPattern}, "Please enter a valid email.")`;
    } else if (field.type === 'date-picker') {
      fieldSchema = string('"Please select a date."');
    } else if (field.type === 'input-otp') {
      fieldSchema = `z.string().regex(/^\\d{6}$/, "OTP must be 6 digits.")`;
    } else if (field.type === 'phone') {
      fieldSchema = string('"Please enter a valid phone number."');
    } else if (field.type === 'tags-input') {
      fieldSchema = mode === 'remote'
        ? `z.string()${field.required ? '' : '.optional()'}.transform(${parseTags}).pipe(z.array(z.string())${field.required ? '.min(1, "Please add at least one tag.")' : ''})`
        : `z.array(z.string())${field.required ? '.min(1, "Please add at least one tag.")' : '.default([])'}`;
    } else if (isMultiChoice) {
      fieldSchema = field.required ? `z.array(z.string()).min(1, "This field is required.")` : `z.array(z.string()).default([])`;
    } else if (field.type === 'file') {
      fieldSchema = `z.array(${zod3 ? 'z.instanceof(File)' : 'z.file()'})${field.required ? '.min(1, "Please select a file.")' : '.default([])'}`;
    } else if (field.type === 'location-input') {
      const [country, state] = getLocationKeys(field);
      schema += `  ${country}: ${field.required ? 'z.string().min(1, "Please select a country.")' : 'z.string().optional()'},\n`;
      schema += `  ${state}: z.string().optional(),\n`;
      return;
    }

    if (field.required && !isMultiChoice && !['boolean', 'tags-input', 'file', 'number', 'slider', 'input-otp'].includes(field.type)) {
      fieldSchema += `.min(1, "This field is required.")`;
    } else if (!field.required && ['email', 'input-otp'].includes(field.type)) {
      fieldSchema = `${fieldSchema}.or(z.literal("")).optional()`;
    } else if (!field.required && !isMultiChoice && !['boolean', 'tags-input', 'file'].includes(field.type)) {
      fieldSchema += '.optional()';
    }

    schema += `  ${field.named_id || 'field'}: ${fieldSchema},\n`;
  });

  schema += `});`;
  return schema;
}

// Generate Valibot schema
function generateValibotSchema(fields: InputTypeV2[], mode: ModeType): string {
  let schema = `import * as v from 'valibot';\n\nexport const schema = v.object({\n`;

  fields.forEach(field => {
    if (field.type === 'h1' || field.type === 'h2' || field.type === 'h3' || field.type === 'desc' || field.type === 'separator') {
      return;
    }

    const requiredMessage = JSON.stringify(`Please enter your ${field.label?.toLowerCase() || 'value'}.`);
    const isMultiChoice = (field.type === 'select' || field.type === 'combobox') && Boolean(field.multiple);
    let fieldSchema = field.required ? `v.pipe(v.string(), v.nonEmpty(${requiredMessage}))` : `v.optional(v.string())`;

    if (field.type === 'number' || field.type === 'slider') {
      const bounds = field.type === 'slider' ? `, v.minValue(${field.min ?? 0}), v.maxValue(${field.max ?? 100})` : '';
      fieldSchema = `v.pipe(v.number(), v.finite()${bounds})`;
      if (!field.required) fieldSchema = `v.optional(${fieldSchema})`;
    } else if (field.type === 'boolean') {
      fieldSchema = field.required ? `v.pipe(v.optional(v.boolean(), false), v.check((value: boolean) => value, 'This field is required.'))` : `v.optional(v.boolean(), false)`;
    } else if (field.type === 'email') {
      fieldSchema = `v.pipe(v.string(), v.regex(${emailPattern}, 'Please enter a valid email.'))`;
      if (!field.required) fieldSchema = `v.optional(v.union([${fieldSchema}, v.literal('')]))`;
    } else if (field.type === 'date-picker') {
      fieldSchema = field.required ? `v.pipe(v.string(), v.nonEmpty('Please select a date.'))` : `v.optional(v.string())`;
    } else if (field.type === 'input-otp') {
      fieldSchema = `v.pipe(v.string(), v.regex(/^\\d{6}$/, 'OTP must be 6 digits.'))`;
      if (!field.required) fieldSchema = `v.optional(v.union([${fieldSchema}, v.literal('')]))`;
    } else if (field.type === 'phone') {
      fieldSchema = field.required ? `v.pipe(v.string(), v.nonEmpty('Please enter a valid phone number.'))` : `v.optional(v.string())`;
    } else if (field.type === 'tags-input') {
      const minTags = field.required ? `, v.minLength(1, 'Please add at least one tag.')` : '';
      fieldSchema = mode === 'remote'
        ? `v.pipe(${field.required ? 'v.string()' : "v.optional(v.string(), '')"}, v.transform(${parseTags})${minTags})`
        : field.required ? `v.pipe(v.array(v.string())${minTags})` : `v.optional(v.array(v.string()), [])`;
    } else if (isMultiChoice) {
      fieldSchema = field.required
        ? `v.pipe(v.array(v.string()), v.minLength(1, 'This field is required.'))`
        : `v.optional(v.array(v.string()), [])`;
    } else if (field.type === 'file') {
      fieldSchema = field.required ? `v.pipe(v.array(v.file()), v.minLength(1, 'Please select a file.'))` : `v.optional(v.array(v.file()), [])`;
    } else if (field.type === 'location-input') {
      const [country, state] = getLocationKeys(field);
      schema += `  ${country}: ${field.required ? "v.pipe(v.string(), v.nonEmpty('Please select a country.'))" : 'v.optional(v.string())'},\n`;
      schema += `  ${state}: v.optional(v.string()),\n`;
      return;
    }

    schema += `  ${field.named_id || 'field'}: ${fieldSchema},\n`;
  });

  schema += `});`;
  return schema;
}

// Generate ArkType schema
function generateArkTypeSchema(fields: InputTypeV2[], mode: ModeType): string {
  let schema = `import { scope } from 'arktype';\n\nconst formScope = scope({}, { exactOptionalPropertyTypes: false });\n\nexport const schema = formScope.type({\n`;

  fields.forEach(field => {
    if (field.type === 'h1' || field.type === 'h2' || field.type === 'h3' || field.type === 'desc' || field.type === 'separator') {
      return;
    }

    const isMultiChoice = (field.type === 'select' || field.type === 'combobox') && Boolean(field.multiple);
    let optional = !field.required && field.type !== 'boolean';
    let fieldSchema = field.required ? `"string >= 1"` : `"string"`;

    if (field.type === 'number' || field.type === 'slider') {
      fieldSchema = field.type === 'slider' ? `"${field.min ?? 0} <= number <= ${field.max ?? 100}"` : `"number"`;
    } else if (field.type === 'boolean') {
      fieldSchema = !field.required ? `"boolean = false"` : mode !== 'superforms'
        ? `"true"`
        : `formScope.type("boolean").narrow((value): boolean => value)`;
    } else if (field.type === 'email') {
      fieldSchema = field.required ? `${emailPattern}` : `[${emailPattern}, '|', "''"]`;
    } else if (field.type === 'date-picker') {
      fieldSchema = field.required ? `"string >= 1"` : `"string"`;
    } else if (field.type === 'input-otp') {
      fieldSchema = field.required ? `/^\\d{6}$/` : `/^(?:\\d{6})?$/`;
    } else if (field.type === 'phone') {
      fieldSchema = field.required ? `"string >= 1"` : `"string"`;
    } else if (field.type === 'tags-input') {
      const tags = field.required ? `"string[] >= 1"` : `"string[]"`;
      fieldSchema = mode === 'remote'
        ? `formScope.type("string").pipe(${parseTags}, formScope.type(${tags}))${field.required ? '' : '.default("")'}`
        : field.required ? tags : `formScope.type(${tags}).default(() => [])`;
      optional = false;
    } else if (isMultiChoice) {
      fieldSchema = field.required ? `"string[] >= 1"` : `formScope.type("string[]").default(() => [])`;
      optional = false;
    } else if (field.type === 'file') {
      fieldSchema = field.required ? `"File[] >= 1"` : `formScope.type("File[]").default(() => [])`;
      optional = false;
    } else if (field.type === 'location-input') {
      const [country, state] = getLocationKeys(field);
      schema += field.required ? `  ${country}: "string >= 1",\n` : `  "${country}?": "string",\n`;
      schema += `  "${state}?": "string",\n`;
      return;
    }

    schema += `  ${JSON.stringify((field.named_id || 'field') + (optional ? '?' : ''))}: ${fieldSchema},\n`;
  });

  return `${schema}});`;
}

// Generate schema based on type
const parseTags = `(value) => (value ?? '').split(',').map((tag) => tag.trim()).filter(Boolean)`;

export function generateSchema(fields: InputTypeV2[], schemaType: SchemaType, mode: ModeType = 'superforms'): string {
  switch (schemaType) {
    case 'zod':
      return generateZodSchema(fields, mode);
    case 'zod3':
      return generateZodSchema(fields, mode, true);
    case 'valibot':
      return generateValibotSchema(fields, mode);
    case 'arktype':
      return generateArkTypeSchema(fields, mode);
    default:
      return generateZodSchema(fields, mode);
  }
}

// Generate Superforms server code
export function generateSuperformsServer(schemaType: SchemaType, fields: InputTypeV2[] = []): string {
  const adapter = getServerAdapter(schemaType);
  const adapterOptions = schemaType === 'arktype' ? `, {
  defaults: ${JSON.stringify(getArkTypeDefaults(fields), null, 2).replace(/\n/g, '\n  ')},
  jsonSchema: schema.toJsonSchema({
    fallback: {
      proto: ({ base }) => ({ ...base, type: 'string', format: 'binary' }),
      default: ({ base }) => base
    }
  })
}` : '';
  const clearPasswords = fields.filter(field => field.type === 'password')
    .map(field => `    form.data.${field.named_id} = '';\n`).join('');
  return `import type { Actions } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { fail, message, superValidate } from 'sveltekit-superforms';
import { ${adapter} } from 'sveltekit-superforms/adapters';
import { schema } from './schema';

const adapter = ${adapter}(schema${adapterOptions});

export const load: PageServerLoad = async () => {
  return { form: await superValidate(adapter) };
};

export const actions: Actions = {
  default: async ({ request }) => {
    const form = await superValidate(request, adapter);
    // If form.valid is true, save form.data here before returning the form.
${clearPasswords}    if (!form.valid) {
      return fail(400, { form });
    }
    return message(form, 'Form submitted successfully!');
  }
};`;
}

function getArkTypeDefaults(fields: InputTypeV2[]) {
  const defaults: Record<string, string | number | boolean | []> = {};
  for (const field of fields) {
    if (isDisplayElement(field.type)) continue;
    const name = field.named_id || 'field';
    if (field.type === 'location-input') {
      const [country, state] = getLocationKeys(field);
      defaults[country] = '';
      defaults[state] = '';
    } else if (field.type === 'boolean') {
      defaults[name] = false;
    } else if (field.type === 'file' || field.type === 'tags-input' ||
      ((field.type === 'select' || field.type === 'combobox') && field.multiple)) {
      defaults[name] = [];
    } else if (field.type === 'number' || field.type === 'slider') {
      if (field.required || field.type === 'slider') defaults[name] = field.min ?? 0;
    } else {
      defaults[name] = '';
    }
  }
  return defaults;
}

// Generate Superforms client code with Field component
export function generateSuperformsClient(rows: FieldRow[], schemaType: SchemaType): string {
  const adapter = getClientAdapter(schemaType);
  const fields = rows.flatMap(r => r.fields);
  const uniqueImports = getUniqueImports(fields);

  const fileFields = fields.filter(field => field.type === 'file');

  let code = `<script lang="ts">
  import { superForm${fileFields.length ? ', filesProxy' : ''} } from 'sveltekit-superforms';
  import { ${adapter} } from 'sveltekit-superforms/adapters';
  import type { PageData } from './$types';
  import { schema } from './schema';
  import { untrack } from 'svelte';
  // Field Components
  import * as Field from '#lib/components/ui/field/index.ts';
  // UI Components
  import { Button } from '#lib/components/ui/button/index.ts';`;

  // Add component-specific imports
  if (uniqueImports.has('Input') || fileFields.length > 0) {
    code += `\n  import { Input } from '#lib/components/ui/input/index.ts';`;
  }
  if (uniqueImports.has('Textarea')) {
    code += `\n  import { Textarea } from '#lib/components/ui/textarea/index.ts';`;
  }
  if (uniqueImports.has('Switch')) {
    code += `\n  import { Switch } from '#lib/components/ui/switch/index.ts';`;
  }
  if (uniqueImports.has('Checkbox')) {
    code += `\n  import { Checkbox } from '#lib/components/ui/checkbox/index.ts';`;
  }
  if (uniqueImports.has('Select')) {
    code += `\n  import * as Select from '#lib/components/ui/select/index.ts';`;
  }
  if (uniqueImports.has('RadioGroup')) {
    code += `\n  import * as RadioGroup from '#lib/components/ui/radio-group/index.ts';`;
  }
  if (uniqueImports.has('Slider')) {
    code += `\n  import { Slider } from '#lib/components/ui/slider/index.ts';`;
  }
  if (uniqueImports.has('InputOTP')) {
    code += `\n  import * as InputOTP from '#lib/components/ui/input-otp/index.ts';`;
    code += `\n  import { REGEXP_ONLY_DIGITS } from 'bits-ui';`;
  }
  if (uniqueImports.has('Combobox')) {
    code += `\n  import * as Popover from '#lib/components/ui/popover/index.ts';`;
    code += `\n  import * as Command from '#lib/components/ui/command/index.ts';`;
    code += `\n  import Check from '@lucide/svelte/icons/check';`;
    code += `\n  import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';`;
    code += `\n  import { cn } from '#lib/utils.ts';`;
  }
  if (uniqueImports.has('TagsInput')) {
    code += `\n  import TagsInput from '#lib/components/ui/tags-input/tags-input.svelte';`;
  }

  code += `

  let { data }: { data: PageData } = $props();

  const { form: formData, errors, enhance, message, submitting } = superForm(
    untrack(() => data.form),
    { validators: ${adapter}(schema) }
  );`;

  fileFields.forEach((field, index) => {
    code += `\n  const files${index} = filesProxy(formData, ${JSON.stringify(field.named_id || 'field')});`;
  });

  // Add state variables for components that need them
  const comboboxFields = fields.filter(field => field.type === 'combobox');
  const multiChoiceFields = fields.filter(
    f => f.type === 'tags-input' || ((f.type === 'select' || f.type === 'combobox') && Boolean(f.multiple))
  );

  comboboxFields.forEach(field => {
    code += `\n  let ${field.named_id || 'field'}Open = $state(false);`;
  });

  if (multiChoiceFields.length > 0) {
    code += `\n\n  // Initialize multi-select fields\n`;
    multiChoiceFields.forEach(f => {
      const key = f.named_id || 'field';
      code += `  if (!Array.isArray($formData.${key})) $formData.${key} = [];\n`;
    });
  }

  code += `
<\/script>

{#if $message}
  <p role="status" class="text-emerald-500 text-sm mb-4">{$message}</p>
{/if}

<form method="POST"${fileFields.length ? ' enctype="multipart/form-data"' : ''} use:enhance class="space-y-4">
  <Field.Group>
`;

  // Generate code for each row, handling side-by-side layout
  rows.forEach(row => {
    if (row.fields.length > 1) {
      // Side-by-side layout
      code += `    <div class="grid gap-4 sm:grid-cols-2">\n`;
      row.fields.forEach(field => {
        code += `      <div>\n`;
        // Add extra indentation for side-by-side fields
        const fieldCode = generateFieldCode(field, fileFields.indexOf(field)).replace(/^    /gm, '        ');
        code += fieldCode;
        code += `      </div>\n`;
      });
      code += `    </div>\n`;
    } else if (row.fields.length === 1) {
      // Single field - full width
      code += generateFieldCode(row.fields[0], fileFields.indexOf(row.fields[0]));
    }
  });

  code += `  </Field.Group>

  <Button type="submit" disabled={$submitting}>{$submitting ? 'Submitting…' : 'Submit'}</Button>
</form>`;

  return code;
}

// Generate code for a single field with Field component wrapper
function generateFieldCode(field: InputTypeV2, fileIndex: number): string {
  const { type, category, named_id = 'field' } = field;
  const label = escapeMarkup(field.label);
  const description = escapeMarkup(field.description);
  const placeholder = escapeMarkup(field.placeholder);
  const feedback = (key = named_id) => `      <Field.Error errors={$errors.${key}?.map((message) => ({ message }))} />`;
  const invalid = `aria-invalid={Boolean($errors.${named_id}?.length)}`;

  // Handle display elements
  if (type === 'h1') {
    return `    <h1 class="text-2xl font-bold">${label}</h1>\n`;
  }
  if (type === 'h2') {
    return `    <h2 class="text-xl font-semibold">${label}</h2>\n`;
  }
  if (type === 'h3') {
    return `    <h3 class="text-lg font-medium">${label}</h3>\n`;
  }
  if (type === 'desc') {
    return `    <p class="text-muted-foreground text-sm">${label}</p>\n`;
  }
  if (type === 'separator') {
    return `    <Field.Separator />\n`;
  }

  // Text-based inputs (text, email, password, number)
  if (['text', 'email', 'password', 'number', 'date-picker', 'phone'].includes(type)) {
    const inputType = type === 'date-picker' ? 'date' : type === 'phone' ? 'tel' : type;
    return `    <Field.Field>
      <Field.Label for="${named_id}">${label}</Field.Label>
      <Input
        type="${inputType}"
        id="${named_id}"
        name="${named_id}"
        placeholder="${placeholder}"
        bind:value={$formData.${named_id}}
        ${invalid}
      />
${feedback()}
      <Field.Description>${description}</Field.Description>
    </Field.Field>
`;
  }

  // Textarea
  if (type === 'textarea') {
    return `    <Field.Field>
      <Field.Label for="${named_id}">${label}</Field.Label>
      <Textarea
        id="${named_id}"
        name="${named_id}"
        placeholder="${placeholder}"
        bind:value={$formData.${named_id}}
        ${invalid}
      />
${feedback()}
      <Field.Description>${description}</Field.Description>
    </Field.Field>
`;
  }

  if (type === 'boolean' && (category === 'switch' || category === 'checkbox')) {
    const component = category === 'switch' ? 'Switch' : 'Checkbox';
    const hasError = `Boolean($errors.${named_id}?.length)`;
    const descriptionId = description ? `${named_id}-description` : '';
    const errorId = `${named_id}-error`;
    const control = `          <${component}
            id="${named_id}"
            name="${named_id}"
            bind:checked={$formData.${named_id}}
            ${invalid}
            aria-labelledby="${named_id}-title"
            aria-describedby={${hasError} ? "${descriptionId ? `${descriptionId} ` : ''}${errorId}" : ${descriptionId ? JSON.stringify(descriptionId) : 'undefined'}}${field.disabled ? '\n            disabled' : ''}
          />`;
    const content = `          <Field.Content>
            <Field.Title id="${named_id}-title">${label}</Field.Title>${description ? `\n            <Field.Description id="${descriptionId}">${description}</Field.Description>` : ''}
          </Field.Content>`;
    const children = category === 'switch' ? [content, control] : [control, content];

    return `    <div class="space-y-1.5">
      <Field.Label for="${named_id}">
        <Field.Field orientation="horizontal" data-invalid={${hasError} || undefined}${field.disabled ? ' data-disabled="true"' : ''}>
${children.join('\n')}
        </Field.Field>
      </Field.Label>
      <Field.Error id="${errorId}" errors={$errors.${named_id}?.map((message) => ({ message }))} />
    </div>
`;
  }

  // Select
  if (type === 'select') {
    const options = getOptions(field);

    const optionsCode = options.map(opt =>
      `          <Select.Item value="${escapeMarkup(opt.value)}" label="${escapeMarkup(opt.label)}">${escapeMarkup(opt.label)}</Select.Item>`
    ).join('\n');

    const selectType = field.multiple ? 'multiple' : 'single';
    return `    <Field.Field>
      <Field.Label for="${named_id}">${label}</Field.Label>
      <Select.Root type="${selectType}" name="${named_id}" bind:value={$formData.${named_id}}>
        <Select.Trigger id="${named_id}" ${invalid}>
          {[$formData.${named_id}].flat().map((value) => (${JSON.stringify(options)}).find((option) => option.value === value)?.label).filter(Boolean).join(', ') || ${JSON.stringify(field.placeholder || 'Select an option')}}
        </Select.Trigger>
        <Select.Content>
${optionsCode}
        </Select.Content>
      </Select.Root>
${feedback()}
      <Field.Description>${description}</Field.Description>
    </Field.Field>
`;
  }

  // Radio Group
  if (type === 'radio') {
    const options = getOptions(field);

    const radioItemsCode = options.map((opt, index) =>
      `        <Field.Field orientation="horizontal">
          <RadioGroup.Item id="${named_id}-${index}" value="${escapeMarkup(opt.value)}" />
          <Field.Label for="${named_id}-${index}" class="font-normal">${escapeMarkup(opt.label)}</Field.Label>
        </Field.Field>`
    ).join('\n');

    const descriptionId = description ? `${named_id}-description` : '';
    const errorId = `${named_id}-error`;
    return `    <Field.Set class="w-full min-w-0 max-w-xs">
      <Field.Legend id="${named_id}-legend" variant="label">${label}</Field.Legend>${description ? `\n      <Field.Description id="${descriptionId}">${description}</Field.Description>` : ''}
      <RadioGroup.Root
        name="${named_id}"
        bind:value={$formData.${named_id}}
        aria-labelledby="${named_id}-legend"
        aria-describedby={Boolean($errors.${named_id}?.length) ? "${descriptionId ? `${descriptionId} ` : ''}${errorId}" : ${descriptionId ? JSON.stringify(descriptionId) : 'undefined'}}
        ${invalid}${field.required ? '\n        aria-required="true"' : ''}${field.disabled ? '\n        disabled' : ''}
      >
${radioItemsCode}
      </RadioGroup.Root>
      <Field.Error id="${errorId}" errors={$errors.${named_id}?.map((message) => ({ message }))} />
    </Field.Set>
`;
  }

  // Slider
  if (type === 'slider') {
    return `    <Field.Field>
      <Field.Label>${label}: {$formData.${named_id}}</Field.Label>
      <Slider
        type="single"
        name="${named_id}"
        min={${field.min ?? 0}}
        max={${field.max ?? 100}}
        bind:value={$formData.${named_id}}
        ${invalid}
      />
      <Field.Description>${description}</Field.Description>
${feedback()}
    </Field.Field>
`;
  }

  // Input OTP
  if (type === 'input-otp') {
    return `    <Field.Field>
      <Field.Label for="${named_id}">${label}</Field.Label>
      <InputOTP.Root
        maxlength={6}
        name="${named_id}"
        bind:value={$formData.${named_id}}
        ${invalid}
        pattern={REGEXP_ONLY_DIGITS}
      >
        {#snippet children({ cells })}
          <InputOTP.Group>
            {#each cells.slice(0, 3) as cell}
              <InputOTP.Slot {cell} />
            {/each}
          </InputOTP.Group>
          <InputOTP.Separator />
          <InputOTP.Group>
            {#each cells.slice(3, 6) as cell}
              <InputOTP.Slot {cell} />
            {/each}
          </InputOTP.Group>
        {/snippet}
      </InputOTP.Root>
${feedback()}
      <Field.Description>${description}</Field.Description>
    </Field.Field>
`;
  }

  // Combobox
  if (type === 'combobox') {
    const options = getOptions(field);

    const optionsArrayCode = JSON.stringify(options, null, 2)
      .split('\n')
      .map((line, i) => i === 0 ? line : '    ' + line)
      .join('\n');

    if (field.multiple) {
      return `    <Field.Field>
      <Field.Label>${label}</Field.Label>
      {@const options = ${optionsArrayCode}}
      {@const selectedValues = $formData.${named_id}}
      {@const selectedLabels = options
        .filter((opt) => selectedValues.includes(opt.value))
        .map((opt) => opt.label)
        .join(', ')}
      <Popover.Root bind:open={${named_id}Open}>
        <Popover.Trigger>
          {#snippet child({ props })}
            <Button variant="outline" class="w-full justify-between" {...props} role="combobox" type="button" ${invalid}>
              {selectedValues.length > 0 ? selectedLabels : ${JSON.stringify(field.placeholder || 'Select...')}}
              <ChevronsUpDown class="opacity-50" />
            </Button>
          {/snippet}
        </Popover.Trigger>
        <Popover.Content align="start" class="w-full p-0">
          <Command.Root>
            <Command.Input placeholder="${placeholder || 'Search...'}" class="h-9" />
            <Command.List class="w-full">
              <Command.Empty>No results found.</Command.Empty>
              <Command.Group>
                {#each options as option}
                  <Command.Item
                    value={option.value}
                    onSelect={() => {
                      const current = $formData.${named_id};
                      $formData.${named_id} = current.includes(option.value)
                        ? current.filter((v) => v !== option.value)
                        : [...current, option.value];
                    }}
                  >
                    <Check class={cn(!selectedValues.includes(option.value) && 'text-transparent')} />
                    {option.label}
                  </Command.Item>
                {/each}
              </Command.Group>
            </Command.List>
          </Command.Root>
        </Popover.Content>
      </Popover.Root>
      {#each $formData.${named_id} as v (v)}
        <input type="hidden" name="${named_id}" value={v} />
      {/each}
${feedback()}
      <Field.Description>${description}</Field.Description>
    </Field.Field>
`;
    }

    return `    <Field.Field>
      <Field.Label>${label}</Field.Label>
      {@const options = ${optionsArrayCode}}
      <Popover.Root bind:open={${named_id}Open}>
        <Popover.Trigger>
          {#snippet child({ props })}
            <Button variant="outline" class="w-full justify-between" {...props} role="combobox" type="button" ${invalid}>
              {$formData.${named_id} || ${JSON.stringify(field.placeholder || 'Select...')}}
              <ChevronsUpDown class="opacity-50" />
            </Button>
          {/snippet}
        </Popover.Trigger>
        <Popover.Content align="start" class="w-full p-0">
          <Command.Root>
            <Command.Input placeholder="${placeholder || 'Search...'}" class="h-9" />
            <Command.List class="w-full">
              <Command.Empty>No results found.</Command.Empty>
              <Command.Group>
                {#each options as option}
                  <Command.Item
                    value={option.value}
                    onSelect={() => { $formData.${named_id} = option.value; ${named_id}Open = false; }}
                  >
                    <Check class={cn($formData.${named_id} !== option.value && 'text-transparent')} />
                    {option.label}
                  </Command.Item>
                {/each}
              </Command.Group>
            </Command.List>
          </Command.Root>
        </Popover.Content>
      </Popover.Root>
      <input type="hidden" name="${named_id}" bind:value={$formData.${named_id}} />
${feedback()}
      <Field.Description>${description}</Field.Description>
    </Field.Field>
`;
  }

  if (type === 'file') {
    return `    <Field.Field>
      <Field.Label for="${named_id}">${label}</Field.Label>
      <Input type="file" id="${named_id}" name="${named_id}" multiple bind:files={$files${fileIndex}} ${invalid} />
      <Field.Description>${description}</Field.Description>
${feedback()}
    </Field.Field>
`;
  }

  // Location Input
  if (type === 'location-input') {
    const [country, state] = getLocationKeys(field);
    return `    <Field.Set>
      <Field.Legend>${label}</Field.Legend>
      <Field.Description>${description}</Field.Description>
      <Field.Label for="${country}">Country</Field.Label>
      <Input id="${country}" name="${country}" bind:value={$formData.${country}} aria-invalid={Boolean($errors.${country}?.length)} />
${feedback(country)}
      <Field.Label for="${state}">State</Field.Label>
      <Input id="${state}" name="${state}" bind:value={$formData.${state}} aria-invalid={Boolean($errors.${state}?.length)} />
${feedback(state)}
    </Field.Set>
`;
  }

  // Tags Input
  if (type === 'tags-input') {
    return `    <Field.Field>
      <Field.Label>${label}</Field.Label>
      <TagsInput
        placeholder="${placeholder || 'Add tag...'}"
        bind:value={$formData.${named_id}}
        ${invalid}
      />
      {#each $formData.${named_id} as tag (tag)}
        <input type="hidden" name="${named_id}" value={tag} />
      {/each}
${feedback()}
      <Field.Description>${description}</Field.Description>
    </Field.Field>
`;
  }

  // Default fallback for unsupported types
  return `    <!-- ${type} field: ${label} - Add custom implementation -->
    <Field.Field>
      <Field.Label for="${named_id}">${label}</Field.Label>
      <Input
        id="${named_id}"
        name="${named_id}"
        placeholder="${placeholder}"
        bind:value={$formData.${named_id}}
        ${invalid}
      />
      <Field.Description>${description}</Field.Description>
    </Field.Field>
`;
}

// Generate the plain SvelteKit export
export function generateRemoteServer(): string {
  return `import { form } from '$app/server';
import { schema } from './schema';

export const submitForm = form(schema, async (_data) => {
  // Save the validated data here.
  return { message: 'Form submitted successfully!' };
});`;
}

export function generateRemoteClient(rows: FieldRow[]): string {
  const markup = rows.map(row => {
    const fields = row.fields.map(generateRemoteFieldCode).join('\n');
    if (row.fields.length < 2) return fields;
    return `  <div class="form-row">
${fields.split('\n').map(line => '  ' + line).join('\n')}
  </div>`;
  }).join('\n\n');

  const layout = rows.some(row => row.fields.length > 1) ? `

<style>
  .form-row {
    display: grid;
    gap: 1rem;
  }

  @media (min-width: 40rem) {
    .form-row {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>` : '';

  return `<script lang="ts">
  import { submitForm } from './form.remote';
</script>

<form {...submitForm}>
${markup}

  <button type="submit" disabled={submitForm.pending > 0}>
    {submitForm.pending ? 'Submitting…' : 'Submit'}
  </button>
</form>

{#if submitForm.result}
  <p role="status">{submitForm.result.message}</p>
{/if}${layout}`;
}

function generateRemoteFieldCode(field: InputTypeV2): string {
  const name = field.named_id || 'field';
  const label = escapeMarkup(field.label);
  const description = escapeMarkup(field.description);
  const placeholder = escapeMarkup(field.placeholder);
  const { type } = field;

  if (type === 'h1' || type === 'h2' || type === 'h3') {
    return `  <${type}>${label}</${type}>`;
  }
  if (type === 'desc') return `  <p>${label || description}</p>`;
  if (type === 'separator') return '  <hr />';

  const flags = `${field.required && type !== 'radio' ? ' required' : ''}${field.disabled ? ' disabled' : ''}`;
  const attributes = `id="${escapeMarkup(name)}"${flags}${placeholder ? ` placeholder="${placeholder}"` : ''}`;
  const feedback = (key: string) => `    {#each submitForm.fields[${JSON.stringify(key)}].issues() ?? [] as issue, index (index)}
      <p role="alert">{issue.message}</p>
    {/each}`;
  const hint = description ? `    <p>${description}</p>\n` : '';
  const fieldAccessor = `submitForm.fields[${JSON.stringify(name)}]`;

  if (type === 'radio') {
    const choices = getOptions(field).map(option => `    <label>
      <input {...${fieldAccessor}.as('radio', ${JSON.stringify(option.value)})}${field.required ? ' required' : ''} />
      ${escapeMarkup(option.label)}
    </label>`).join('\n');
    return `  <fieldset${field.disabled ? ' disabled' : ''}>
    <legend>${label}</legend>
${hint}${choices}
${feedback(name)}
  </fieldset>`;
  }

  if (type === 'location-input') {
    const [country, state] = getLocationKeys(field);
    return `  <fieldset${field.disabled ? ' disabled' : ''}>
    <legend>${label}</legend>
${hint}    <label>
      Country
      <input {...submitForm.fields.${country}.as('text')}${field.required ? ' required' : ''} />
    </label>
${feedback(country)}
    <label>
      State
      <input {...submitForm.fields.${state}.as('text')} />
    </label>
${feedback(state)}
  </fieldset>`;
  }

  let control: string;
  if (type === 'select' || type === 'combobox') {
    const options = getOptions(field).map(option =>
      `      <option value="${escapeMarkup(option.value)}">${escapeMarkup(option.label)}</option>`).join('\n');
    const emptyOption = field.multiple ? '' : `      <option value="">${placeholder || 'Select an option'}</option>\n`;
    control = `<select {...${fieldAccessor}.as('${field.multiple ? 'select multiple' : 'select'}')} id="${escapeMarkup(name)}"${flags}>
${emptyOption}${options}
    </select>`;
  } else if (type === 'textarea' || type === 'tags-input') {
    const tagsPlaceholder = type === 'tags-input' ? `id="${escapeMarkup(name)}"${flags} placeholder="Separate tags with commas"` : attributes;
    control = `<textarea {...${fieldAccessor}.as('text')} ${tagsPlaceholder}></textarea>`;
  } else {
    const inputType = ({
      boolean: 'checkbox',
      'date-picker': 'date',
      slider: 'range',
      phone: 'tel',
      file: 'file multiple'
    } as Record<string, string>)[type] ?? (['email', 'password', 'number'].includes(type) ? type : 'text');
    const extra = type === 'input-otp' ? ' inputmode="numeric" maxlength="6" pattern="[0-9]{6}"'
      : type === 'slider' ? ` min="${field.min ?? 0}" max="${field.max ?? 100}"`
      : type === 'number' ? ' step="any"' : '';
    control = `<input {...${fieldAccessor}.as('${inputType}')} ${attributes}${extra} />`;
  }

  return `  <div>
    <label for="${escapeMarkup(name)}">${label}</label>
    ${control}
${hint}${feedback(name)}
  </div>`;
}

// Generate JSON export
export function generateJSON(rows: FieldRow[]): string {
  return JSON.stringify(rows, null, 2);
}

// Get install command based on package manager
function getInstallCmd(pm: PackageManager): string {
  switch (pm) {
    case 'npm': return 'npm install';
    case 'pnpm': return 'pnpm add';
    case 'yarn': return 'yarn add';
    case 'bun': return 'bun add';
  }
}

// Get npx equivalent based on package manager
function getRunnerCmd(pm: PackageManager): string {
  switch (pm) {
    case 'npm': return 'npx';
    case 'pnpm': return 'pnpm dlx';
    case 'yarn': return 'yarn dlx';
    case 'bun': return 'bunx';
  }
}

// Map component imports to shadcn-svelte component names
function getShadcnComponents(imports: Set<string>): string[] {
  const components: string[] = ['button', 'field']; // button and field are mandatory

  imports.forEach(imp => {
    switch (imp) {
      case 'Input':
        components.push('input');
        break;
      case 'Textarea':
        components.push('textarea');
        break;
      case 'Switch':
        components.push('switch');
        break;
      case 'Checkbox':
        components.push('checkbox');
        break;
      case 'Select':
        components.push('select');
        break;
      case 'RadioGroup':
        components.push('radio-group');
        break;
      case 'Slider':
        components.push('slider');
        break;
      case 'InputOTP':
        components.push('input-otp');
        break;
      case 'Combobox':
        components.push('popover', 'command');
        break;
    }
  });

  // Remove duplicates and return
  return [...new Set(components)];
}

// Generate the setup instructions for the selected export
export function generateInstallCommand(
  fields: InputTypeV2[],
  schemaType: SchemaType,
  mode: ModeType,
  packageManager: PackageManager = 'npm',
  registryOrigin = localRegistryOrigin
): string {
  const pkg = schemaOptions.find(option => option.value === schemaType)?.dependency ?? 'zod@^4';
  const installCmd = getInstallCmd(packageManager);

  const remoteSetup = `
# In SvelteKit 3, add these options to the existing sveltekit(...) call in vite.config.ts:
# experimental: { remoteFunctions: true },
# compilerOptions: { experimental: { async: true } },
# https://svelte.dev/docs/kit/remote-functions`;

  if (mode === 'remote') return `${installCmd} ${pkg}\n${remoteSetup}`;

  const runnerCmd = getRunnerCmd(packageManager);
  const addComponent = `${runnerCmd} shadcn-svelte@latest add`;
  const imports = getUniqueImports(fields);
  const shadcnComponents = getShadcnComponents(imports);
  const deps = mode === 'superforms' ? ['sveltekit-superforms', pkg] : [pkg];
  if (imports.has('Combobox')) deps.push('@lucide/svelte');
  if (imports.has('InputOTP')) deps.push('bits-ui');
  const uiAlias = mode === 'shadcn-spa' ? '$lib/components/ui' : '#lib/components/ui';

  let command = `${installCmd} ${deps.join(' ')}

# Initialize shadcn-svelte if it isn't configured yet
${runnerCmd} shadcn-svelte@latest init
# Use ${uiAlias} as the UI alias in components.json, or match the imports to your alias
${addComponent} ${shadcnComponents.join(' ')}\n`;

  if (imports.has('TagsInput')) {
    command += `${addComponent} ${extrasRegistry}/tags-input.json\n`;
  }

  const fieldTypes = new Set<string>(fields.map(field => field.type));
  const optionalRegistryItems = {
    file: `${extrasRegistry}/file-drop-zone.json`,
    phone: `${extrasRegistry}/phone-input.json`,
    'location-input': new URL('/r/location-input.json', registryOrigin).href,
    password: new URL('/r/password-input.json', registryOrigin).href,
  } satisfies Partial<Record<InputTypeV2['type'], string>>;
  const optionalCommands = Object.entries(optionalRegistryItems)
    .filter(([type]) => fieldTypes.has(type))
    .map(([, url]) => `${addComponent} ${url}`);

  if (optionalCommands.length) {
    command += `\n# Optional components from the builder preview\n${optionalCommands.join('\n')}\n`;
  }

  if (mode === 'shadcn-remote') return `${command.trim()}\n${remoteSetup}`;
  if (mode === 'shadcn-spa') {
    command += '\n# Import Form from ./form.svelte and pass onSubmit={save} to connect your API.\n';
    command += '# Your save function receives validated values and should throw if submission fails.\n';
  }
  return command.trim();
}

// Generate file structure ASCII diagram
export function generateFileStructure(mode: ModeType): string {
  if (mode === 'shadcn-spa') {
    return `📁 your-form/
├── form.svelte
└── schema.ts`;
  }

  if (mode === 'superforms') {
    return `📁 your-route/
├── +page.svelte
├── +page.server.ts
└── schema.ts`;
  }

  // Remote Functions mode
  return `📁 your-route/
├── +page.svelte
├── form.remote.ts
└── schema.ts`;
}

// Generate all code at once
export function generateAllCode(
  rows: FieldRow[],
  schemaType: SchemaType,
  mode: ModeType,
  packageManager: PackageManager = 'npm',
  registryOrigin = localRegistryOrigin
): GeneratedCode {
  const usedNames = new Set<string>();
  const exportRows = rows.map(row => ({
    ...row,
    fields: row.fields.map(field => {
      if (isDisplayElement(field.type)) return field;

      let base = (field.named_id || 'field').replace(/[^a-zA-Z0-9_]/g, '_');
      if (!/^[a-zA-Z_]/.test(base) || base in Object.prototype) base = `field_${base}`;
      if ((mode === 'remote' || mode === 'shadcn-remote') && field.type === 'password' && !base.startsWith('_')) base = `_${base}`;
      let name = base;
      let keys = field.type === 'location-input' ? getLocationKeys({ ...field, named_id: name }) : [name];
      for (let suffix = 2; usedNames.has(name) || keys.some(key => usedNames.has(key)); suffix++) {
        name = `${base}_${suffix}`;
        keys = field.type === 'location-input' ? getLocationKeys({ ...field, named_id: name }) : [name];
      }
      usedNames.add(name);
      keys.forEach(key => usedNames.add(key));
      return { ...field, named_id: name, required: field.required && !field.disabled };
    })
  }));
  const fields = rows.flatMap(r => r.fields);
  const exportFields = exportRows.flatMap(row => row.fields);
  let client: string;
  let server: string;
  switch (mode) {
    case 'superforms':
      client = generateSuperformsClient(exportRows, schemaType);
      server = generateSuperformsServer(schemaType, exportFields);
      break;
    case 'shadcn-remote':
      client = generateShadcnRemoteClient(exportRows, getUniqueImports(exportFields));
      server = generateRemoteServer();
      break;
    case 'shadcn-spa':
      client = generateShadcnSpaClient(exportRows, getUniqueImports(exportFields), schemaType);
      server = '';
      break;
    default:
      client = generateRemoteClient(exportRows);
      server = generateRemoteServer();
  }

  return {
    schema: generateSchema(exportFields, schemaType, mode),
    client,
    server,
    json: generateJSON(rows),
    install: generateInstallCommand(fields, schemaType, mode, packageManager, registryOrigin),
    structure: generateFileStructure(mode),
  };
}

