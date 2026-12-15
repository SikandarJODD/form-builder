import type { FieldRow, InputTypeV2 } from '../state/form-v2.svelte';
import { escapeMarkup, getLocationKeys, getOptions } from './field-code-utils.ts';

const componentImports: Record<string, string> = {
  Input: "import { Input } from '#lib/components/ui/input/index.ts';",
  Textarea: "import { Textarea } from '#lib/components/ui/textarea/index.ts';",
  Checkbox: "import { Checkbox } from '#lib/components/ui/checkbox/index.ts';",
  Switch: "import { Switch } from '#lib/components/ui/switch/index.ts';",
  Select: "import * as Select from '#lib/components/ui/select/index.ts';",
  RadioGroup: "import * as RadioGroup from '#lib/components/ui/radio-group/index.ts';",
  Slider: "import { Slider } from '#lib/components/ui/slider/index.ts';",
  InputOTP: `import * as InputOTP from '#lib/components/ui/input-otp/index.ts';
  import { REGEXP_ONLY_DIGITS } from 'bits-ui';`,
  Combobox: `import * as Popover from '#lib/components/ui/popover/index.ts';
  import * as Command from '#lib/components/ui/command/index.ts';
  import { Check, ChevronsUpDown } from '@lucide/svelte';`,
  TagsInput: "import TagsInput from '#lib/components/ui/tags-input/tags-input.svelte';",
};

const fieldRef = (name: string) => `field_${name}`;
const fieldError = (name: string) => `<Field.Error id="${name}-error" errors={${fieldRef(name)}.issues()} />`;

export function generateShadcnRemoteClient(rows: FieldRow[], components: ReadonlySet<string>): string {
  const fields = rows.flatMap((row) => row.fields);
  const imports = [...components].map((component) => componentImports[component]);
  const tagFields = fields.filter((field) => field.type === 'tags-input');
  if (tagFields.length) imports.push("import { untrack } from 'svelte';");

  const fieldNames = fields.flatMap((field) => {
    const { type, named_id = 'field' } = field;
    if (['h1', 'h2', 'h3', 'desc', 'separator'].includes(type)) return [];
    if (type === 'location-input') return getLocationKeys(field);
    return [named_id];
  });
  const aliases = fieldNames.length
    ? `\n\n  const {
${fieldNames.map((name) => `    ${name}: ${fieldRef(name)},`).join('\n')}
  } = submitForm.fields;`
    : '';

  const state = [
    ...tagFields.map(({ named_id = 'field' }) =>
      `let tags_${named_id} = $state(untrack(() => ${fieldRef(named_id)}.as('select multiple').value ?? []));`),
    ...fields.filter((field) => field.type === 'combobox' && !field.multiple)
      .map(({ named_id = 'field' }) => `let open_${named_id} = $state(false);`),
  ];

  const markup = rows.flatMap((row) => {
    const controls = row.fields.map(renderField);
    if (controls.length < 2) return controls;
    return [
      `<div class="grid gap-4 sm:grid-cols-2">
${indent(controls.join('\n\n'), 2)}
</div>`,
    ];
  }).join('\n\n');
  const enctype = fields.some((field) => field.type === 'file') ? '\n  enctype="multipart/form-data"' : '';

  return `<script lang="ts">
  import { submitForm } from './form.remote';
  import * as Field from '#lib/components/ui/field/index.ts';
  import { Button } from '#lib/components/ui/button/index.ts';${imports.length ? '\n  ' + imports.join('\n  ') : ''}${aliases}${state.length ? '\n\n  ' + state.join('\n  ') : ''}
</script>

<form
  {...submitForm.enhance(async ({ submit }) => {
    await submit();
  })}${enctype}
  class="space-y-4"
>
  <Field.Group>
${indent(markup, 4)}
  </Field.Group>

  <Button type="submit" disabled={submitForm.pending > 0}>
    {submitForm.pending ? 'Submitting…' : 'Submit'}
  </Button>
</form>

{#if submitForm.result}
  <p role="status" class="mt-4 text-sm">{submitForm.result.message}</p>
{/if}`;
}

function indent(code: string, spaces: number): string {
  return code.replace(/^.+/gm, (line) => ' '.repeat(spaces) + line);
}

function formatProps(props: string[], spaces = 2): string {
  return indent(props.filter(Boolean).join('\n'), spaces);
}

function formatOptions(field: InputTypeV2): string {
  const options = getOptions(field).map(({ value, label }) => `  ${JSON.stringify({ value, label })},`);
  return `[\n${options.join('\n')}\n]`;
}

function renderField(field: InputTypeV2): string {
  const { type, named_id: name = 'field' } = field;
  const label = escapeMarkup(field.label);
  const description = field.description
    ? `<Field.Description id="${name}-description">${escapeMarkup(field.description)}</Field.Description>`
    : '';
  const disabled = field.disabled ? 'disabled' : '';
  const required = field.required ? 'required' : '';
  const ref = fieldRef(name);
  const invalid = `aria-invalid={Boolean(${ref}.issues()?.length)}`;
  const describedBy = `aria-describedby="${field.description ? name + '-description ' : ''}${name}-error"`;
  const props = [`id="${name}"`, describedBy, invalid];
  const placeholder = field.placeholder ? `placeholder="${escapeMarkup(field.placeholder)}"` : '';

  function nativeInput(component: 'Input' | 'Textarea', inputType: string, ...extra: string[]): string {
    return `<${component}
${formatProps([`{...${ref}.as('${inputType}')}`, ...props, ...extra, required, disabled])}
/>`;
  }

  switch (type) {
    case 'h1': return `<h1 class="text-2xl font-bold">${label}</h1>`;
    case 'h2': return `<h2 class="text-xl font-semibold">${label}</h2>`;
    case 'h3': return `<h3 class="text-lg font-medium">${label}</h3>`;
    case 'desc': return `<p class="text-sm text-muted-foreground">${label || escapeMarkup(field.description)}</p>`;
    case 'separator': return '<Field.Separator />';
  }

  function wrap(control: string, heading = `<Field.Label for="${name}">${label}</Field.Label>`): string {
    return `<Field.Field data-invalid={Boolean(${ref}.issues()?.length)}>
${indent([heading, control, description, fieldError(name)].filter(Boolean).join('\n'), 2)}
</Field.Field>`;
  }

  switch (type) {
    case 'boolean': {
      const component = field.category === 'switch' ? 'Switch' : 'Checkbox';
      return wrap(`<${component}
  name={${ref}.as('checkbox').name}
  value="on"
  checked={${ref}.value() ?? false}
${formatProps([...props, required, disabled])}
/>`);
    }
    case 'select': {
      const selectType = field.multiple ? 'multiple' : 'single';
      const inputType = field.multiple ? 'select multiple' : 'select';
      return wrap(`{@const options = ${formatOptions(field)}}
{@const selected = ${ref}.as('${inputType}').value ?? ${field.multiple ? '[]' : "''"}}
{@const selectedLabel = options
  .filter((option) => ${field.multiple ? 'selected.includes(option.value)' : 'selected === option.value'})
  .map((option) => option.label)
  .join(', ')}
<Select.Root
  type="${selectType}"
  name={${ref}.as('${inputType}').name}
  value={selected}
${formatProps([`onValueChange={(value) => ${ref}.set(value)}`, required, disabled])}
>
  <Select.Trigger
${formatProps(props, 4)}
  >
    {selectedLabel || ${JSON.stringify(field.placeholder || 'Select an option')}}
  </Select.Trigger>
  <Select.Content>
    {#each options as option, index (index)}
      <Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
    {/each}
  </Select.Content>
</Select.Root>`);
    }
    case 'radio': {
      const items = getOptions(field).map(({ value, label }, index) =>
        `    <Field.Field orientation="horizontal">
      <RadioGroup.Item id="${name}-${index}" value="${escapeMarkup(value)}" />
      <Field.Label for="${name}-${index}">${escapeMarkup(label)}</Field.Label>
    </Field.Field>`);
      return `<Field.Set>
${indent([`<Field.Legend>${label}</Field.Legend>`, description].filter(Boolean).join('\n'), 2)}
  <RadioGroup.Root
    name={${ref}.as('text').name}
    value={${ref}.value() ?? ''}
    onValueChange={(value) => ${ref}.set(value)}
${formatProps([...props, required, disabled], 4)}
  >
${items.join('\n')}
  </RadioGroup.Root>
  ${fieldError(name)}
</Field.Set>`;
    }
    case 'slider': {
      const min = Number.isFinite(field.min) ? field.min : 0;
      const max = Number.isFinite(field.max) ? field.max : 100;
      const value = `${ref}.value() ?? ${min}`;
      return wrap(`<Slider
  type="single"
  min={${min}}
  max={${max}}
  value={${value}}
  onValueChange={(value) => ${ref}.set(value)}
${formatProps([`aria-labelledby="${name}-label"`, ...props, disabled])}
/>
<input {...${ref}.as('hidden', ${value})}${disabled ? ' disabled' : ''} />`,
      `<span id="${name}-label" class="text-sm font-medium">${label} {${value}}</span>`);
    }
    case 'input-otp':
      return wrap(`<InputOTP.Root
  inputId="${name}"
  name={${ref}.as('text').name}
  value={${ref}.value() ?? ''}
  onValueChange={(value) => ${ref}.set(value)}
  maxlength={6}
  pattern={REGEXP_ONLY_DIGITS}
${formatProps([describedBy, invalid, required, disabled])}
>
  {#snippet children({ cells })}
    <InputOTP.Group>
      {#each cells as cell, index (index)}
        <InputOTP.Slot {cell} />
      {/each}
    </InputOTP.Group>
  {/snippet}
</InputOTP.Root>`);
    case 'tags-input':
      return wrap(`<TagsInput
${formatProps([...props, placeholder, disabled, `bind:value={tags_${name}}`])}
/>
{#each tags_${name} as tag (tag)}
  <input
${formatProps(['type="hidden"', `name={${ref}.as('select multiple').name}`, 'value={tag}', disabled], 4)}
  />
{/each}`);
    case 'location-input': {
      const [country, state] = getLocationKeys(field);
      const inputs = [[country, 'Country', required], [state, 'State', '']].map(([key, text, required]) =>
        `<Field.Field>
  <Field.Label for="${key}">${text}</Field.Label>
  <Input
${formatProps([`{...${fieldRef(key)}.as('text')}`, `id="${key}"`, `aria-describedby="${key}-error"`, required, disabled], 4)}
  />
  ${fieldError(key)}
</Field.Field>`);
      return `<Field.Set>
${indent([`<Field.Legend>${label}</Field.Legend>`, description, ...inputs].filter(Boolean).join('\n\n'), 2)}
</Field.Set>`;
    }
    case 'combobox':
      return wrap(renderCombobox(field, props, disabled));
    case 'textarea':
      return wrap(nativeInput('Textarea', 'text', placeholder));
    case 'file':
      return wrap(nativeInput('Input', 'file multiple'));
    default: {
      const inputType = ({ 'date-picker': 'date', phone: 'tel', email: 'email', password: 'password', number: 'number' } as Record<string, string>)[type] ?? 'text';
      return wrap(nativeInput('Input', inputType, placeholder, type === 'number' ? 'step="any"' : ''));
    }
  }
}

function renderCombobox(field: InputTypeV2, props: string[], disabled: string): string {
  const { named_id: name = 'field', multiple } = field;
  const ref = fieldRef(name);
  const selectType = multiple ? 'select multiple' : 'select';
  const select = multiple
    ? `const next = selected.includes(option.value)
  ? selected.filter((value) => value !== option.value)
  : [...selected, option.value];
${ref}.set(next);`
    : `${ref}.set(option.value);
open_${name} = false;`;
  const hiddenInput = `<input
${formatProps(['type="hidden"', `name={${ref}.as('${selectType}').name}`, multiple ? '{value}' : "value={selected[0] ?? ''}", disabled])}
/>`;
  const hidden = multiple
    ? `{#each selected as value (value)}
${indent(hiddenInput, 2)}
{/each}`
    : hiddenInput;

  return `{@const options = ${formatOptions(field)}}
{@const selected = ${multiple ? `${ref}.as('select multiple').value ?? []` : `[${ref}.value() ?? '']`}}
{@const selectedLabel = options
  .filter((option) => selected.includes(option.value))
  .map((option) => option.label)
  .join(', ')}
<Popover.Root${multiple ? '' : ` bind:open={open_${name}}`}>
  <Popover.Trigger>
    {#snippet child({ props: triggerProps })}
      <Button
${formatProps(['{...triggerProps}', 'type="button"', 'role="combobox"', 'variant="outline"', 'class="w-full justify-between"', ...props, field.required ? 'aria-required="true"' : '', disabled], 8)}
      >
        {selectedLabel || ${JSON.stringify(field.placeholder || 'Select an option')}}
        <ChevronsUpDown aria-hidden="true" />
      </Button>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content align="start" class="w-full p-0">
    <Command.Root>
      <Command.Input placeholder="Search…" />
      <Command.List>
        <Command.Empty>No results found.</Command.Empty>
        {#each options as option, index (index)}
          <Command.Item
            value={option.value}
            keywords={[option.label]}
            onSelect={() => {
${indent(select, 14)}
            }}
          >
            {#if selected.includes(option.value)}<Check aria-hidden="true" />{/if}
            {option.label}
          </Command.Item>
        {/each}
      </Command.List>
    </Command.Root>
  </Popover.Content>
</Popover.Root>
${hidden}`;
}
