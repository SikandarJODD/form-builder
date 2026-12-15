<script lang="ts">
  import * as CodeBlock from "#lib/components/ui/code-block/index.ts";
  import * as Dialog from "#lib/components/ui/dialog/index.ts";
  import Button from "#lib/components/ui/button/button.svelte";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { useHighlightedCode } from "#lib/hooks/use-highlighted-code.svelte.ts";
  import { codeToHtml } from "shiki";
  import { formV2 } from "../state/form-v2.svelte";
  import Copy from "@lucide/svelte/icons/copy";
  import Check from "@lucide/svelte/icons/check";
  import { toast } from "svelte-sonner";
  import { watch } from "runed";

  interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }

  let { open = $bindable(), onOpenChange }: Props = $props();

  let importJson: string = $state("");
  let importError = $state("");
  let fileInput: HTMLInputElement;
  let promptCopied: boolean = $state(false);
  let schemaPopoverOpen: boolean = $state(false);
  let highlightedSchemas: {
    basicField: string;
    selectField: string;
    sideBySide: string;
    fieldType: string;
    rowType: string;
  } = $state({
    basicField: "",
    selectField: "",
    sideBySide: "",
    fieldType: "",
    rowType: "",
  });
  let copiedSchema: string = $state("");

  // TypeScript type definitions for schemas
  const typeDefinitions = {
    basicField: `// Basic Input Field
type Field = {
  id: string;
  type: "text" | "email" | "tel" | "url" | "password" | "number" | "date" | "time" | "datetime-local";
  category: "input";
  label?: string;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number; // for number type
  max?: number; // for number type
};`,
    selectField: `// Select Field with Options
type SelectField = {
  id: string;
  type: "select";
  category: "select";
  label?: string;
  placeholder?: string;
  required?: boolean;
  multiple?: boolean; // false = single, true = multiple
  options: Array<{ id: string; value: string; label: string }>;
};`,
    sideBySide: `// Side-by-Side Fields (Row with multiple fields)
type Row = {
  id: string;
  fields: Field[];
};

// Array of rows for the form
type FormSchema = Row[];`,
    fieldType: `// Complete Field Type Union
type Field =
  | InputField
  | SelectField
  | TextareaField
  | CheckboxField
  | RadioField
  | FileField
  | SwitchField;

type InputField = {
  id: string;
  type: "text" | "email" | "tel" | "url" | "password" | "number" | "date" | "time";
  category: "input";
  label?: string;
  placeholder?: string;
  required?: boolean;
};

type TextareaField = {
  id: string;
  type: "textarea";
  category: "textarea";
  label?: string;
  placeholder?: string;
  rows?: number;
};`,
    rowType: `// Svelte Form Builder import format.
// Use this reference to generate a form. Return only a valid JSON array
// with double-quoted keys and strings. Leave out comments and Markdown fences.
// These types use the same value for type and category:
// ${formV2.availableFields.filter(({ type, category }) => type === category).map(({ type }) => type).join(", ")}.

type FormStructure = Row[];

type Row = {
  id: string; // Unique row ID.
  fields: Field[]; // One full-width field or two side-by-side fields.
};

type Field = {
  id: string; // Unique field ID.
  name: string; // Builder label for the component, e.g. "Input" or "Select".
  named_id?: string; // Unique form submission key, e.g. "email_address".
  type: string; // For most fields, match type and category, e.g. "email".
  category: string; // Use "checkbox" or "switch" with type "boolean".
  // Use category "display" for types "h1", "h2", "h3", "desc", and "separator".
  label?: string; // Label or heading shown on the form.
  description?: string; // Help text shown alongside the field.
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  position: "full" | "left" | "right"; // Use "left" then "right" in a two-field row.
  min?: number; // Lower bound for a number or slider.
  max?: number; // Upper bound for a number or slider.
  options?: Option[]; // Choices for select, radio, and combobox.
  multiple?: boolean; // Select and combobox only. Omit for single selection.
};

type Option = {
  id: string;
  value: string; // Value submitted with the form.
  label: string; // Text shown to the user.
};`,
  };

  // Generate highlighted schemas on demand (prefer watch() over $effect)
  watch(
    () => schemaPopoverOpen,
    (open) => {
      if (open && !highlightedSchemas.basicField) {
        Promise.all([
          codeToHtml(typeDefinitions.basicField, {
            lang: "typescript",
            theme: "vesper",
          }),
          codeToHtml(typeDefinitions.selectField, {
            lang: "typescript",
            theme: "vesper",
          }),
          codeToHtml(typeDefinitions.sideBySide, {
            lang: "typescript",
            theme: "vesper",
          }),
          codeToHtml(typeDefinitions.fieldType, {
            lang: "typescript",
            theme: "vesper",
          }),
          codeToHtml(typeDefinitions.rowType, {
            lang: "typescript",
            theme: "vesper",
          }),
        ]).then(([basicField, selectField, sideBySide, fieldType, rowType]) => {
          highlightedSchemas = {
            basicField,
            selectField,
            sideBySide,
            fieldType,
            rowType,
          };
        });
      }
    }
  );

  // Copy schema to clipboard
  async function copySchema(schema: keyof typeof typeDefinitions) {
    try {
      await navigator.clipboard.writeText(typeDefinitions[schema]);
    } catch {
      toast.error("Could not copy the schema");
      return;
    }
    copiedSchema = schema;
    setTimeout(() => {
      copiedSchema = "";
    }, 2000);
  }

  // AI Prompt for generating form JSON
  const aiPrompt = `Generate a form JSON structure for my Svelte form builder. Use this exact schema:

**Schema:**
- Return an array of rows
- Each row has: "id" (string), "fields" (array)
- Each field must have:
  - "id": unique string (e.g., "field-1")
  - "name": display name (e.g., "Input", "Email")
  - "type": field type (text, email, password, number, textarea, boolean, select, radio, date-picker, slider, input-otp, phone, combobox, tags-input, file, location-input)
  - "category": same as type for most fields, or "checkbox"/"switch" for boolean
  - "label": field label shown to user
  - "description": helper text (optional)
  - "placeholder": placeholder text
  - "required": boolean
  - "position": "full" (or "left"/"right" for side-by-side, max 2 per row)
  - "options": array for select/radio/combobox (each with "id", "value", "label")
  - "multiple": boolean (optional) for select/combobox (false=single, true=multiple)

**Example:**
\`\`\`json
[
  {
    "id": "row-1",
    "fields": [{
      "id": "field-1",
      "name": "Input",
      "type": "text",
      "category": "text",
      "label": "Full Name",
      "description": "Enter your full name",
      "placeholder": "John Doe",
      "required": true,
      "position": "full"
    }]
  }
]
\`\`\`

**My Requirements:**
[Paste your form requirements here - e.g., "Create a contact form with name, email, phone, and message fields"]`;

  // Copy AI prompt to clipboard
  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(aiPrompt);
      promptCopied = true;
      setTimeout(() => {
        promptCopied = false;
      }, 2000);
    } catch (error) {
      toast.error("Could not copy the prompt");
    }
  };

  // Template examples for import
  const templateExamples = [
    {
      name: "Contact form",
      description: "Name, email, and message",
      json: `[
  {
    "id": "row-1",
    "fields": [
      {
        "id": "field-1",
        "name": "Input",
        "type": "text",
        "category": "text",
        "label": "Full Name",
        "description": "Enter your full name",
        "placeholder": "John Doe",
        "required": true,
        "position": "full"
      }
    ]
  },
  {
    "id": "row-2",
    "fields": [
      {
        "id": "field-2",
        "name": "Email",
        "type": "email",
        "category": "email",
        "label": "Email Address",
        "description": "We'll never share your email",
        "placeholder": "john@example.com",
        "required": true,
        "position": "full"
      }
    ]
  },
  {
    "id": "row-3",
    "fields": [
      {
        "id": "field-3",
        "name": "Textarea",
        "type": "textarea",
        "category": "textarea",
        "label": "Message",
        "description": "Enter your message",
        "placeholder": "Your message here...",
        "required": true,
        "position": "full"
      }
    ]
  }
]`,
    },
    {
      name: "Registration",
      description: "Username, email, and password",
      json: `[
  {
    "id": "row-1",
    "fields": [
      {
        "id": "field-1",
        "name": "Input",
        "type": "text",
        "category": "text",
        "label": "Username",
        "description": "Choose a unique username",
        "placeholder": "username",
        "required": true,
        "position": "full"
      }
    ]
  },
  {
    "id": "row-2",
    "fields": [
      {
        "id": "field-2",
        "name": "Email",
        "type": "email",
        "category": "email",
        "label": "Email",
        "description": "Your email address",
        "placeholder": "you@example.com",
        "required": true,
        "position": "full"
      }
    ]
  },
  {
    "id": "row-3",
    "fields": [
      {
        "id": "field-3",
        "name": "Password",
        "type": "password",
        "category": "password",
        "label": "Password",
        "description": "Minimum 8 characters",
        "placeholder": "Enter password",
        "required": true,
        "position": "left"
      },
      {
        "id": "field-4",
        "name": "Password",
        "type": "password",
        "category": "password",
        "label": "Confirm Password",
        "description": "Re-enter password",
        "placeholder": "Confirm password",
        "required": true,
        "position": "right"
      }
    ]
  },
  {
    "id": "row-4",
    "fields": [
      {
        "id": "field-5",
        "name": "Checkbox",
        "type": "boolean",
        "category": "checkbox",
        "label": "I agree to the terms and conditions",
        "description": "",
        "placeholder": "",
        "required": true,
        "position": "full"
      }
    ]
  }
]`,
    },
    {
      name: "Survey",
      description: "Multiple choice, rating, and comments",
      json: `[
  {
    "id": "row-1",
    "fields": [
      {
        "id": "field-1",
        "name": "Select",
        "type": "select",
        "category": "select",
        "label": "How did you hear about us?",
        "description": "Select one option",
        "placeholder": "Select an option",
        "required": true,
        "position": "full",
        "options": [
          { "id": "opt-1", "value": "social", "label": "Social Media" },
          { "id": "opt-2", "value": "search", "label": "Search Engine" },
          { "id": "opt-3", "value": "friend", "label": "Friend/Colleague" },
          { "id": "opt-4", "value": "other", "label": "Other" }
        ]
      }
    ]
  },
  {
    "id": "row-2",
    "fields": [
      {
        "id": "field-2",
        "name": "Radio Group",
        "type": "radio",
        "category": "radio",
        "label": "Rate your experience",
        "description": "How satisfied are you?",
        "placeholder": "",
        "required": true,
        "position": "full",
        "options": [
          { "id": "opt-5", "value": "excellent", "label": "Excellent" },
          { "id": "opt-6", "value": "good", "label": "Good" },
          { "id": "opt-7", "value": "average", "label": "Average" },
          { "id": "opt-8", "value": "poor", "label": "Poor" }
        ]
      }
    ]
  },
  {
    "id": "row-3",
    "fields": [
      {
        "id": "field-3",
        "name": "Textarea",
        "type": "textarea",
        "category": "textarea",
        "label": "Additional Comments",
        "description": "Share your thoughts",
        "placeholder": "Optional feedback...",
        "required": false,
        "position": "full"
      }
    ]
  }
]`,
    },
  ];

  const jsonExample = JSON.stringify(
    JSON.parse(templateExamples[0].json).slice(0, 1),
    null,
    2
  );
  const jsonExampleLines = useHighlightedCode(() => jsonExample, () => "json");

  const schemaSections = [
    { key: "rowType", title: "Form structure" },
    { key: "basicField", title: "Input field" },
    { key: "selectField", title: "Select field" },
    { key: "sideBySide", title: "Side-by-side fields" },
    { key: "fieldType", title: "Field types" },
  ] as const;

  const setImportJson = (value: string) => {
    importJson = value;
    importError = "";
  };

  const handleImport = () => {
    if (!importJson.trim()) return;

    try {
      let parsed;
      try {
        parsed = JSON.parse(importJson);
      } catch {
        throw new Error(
          "Enter valid JSON. Check for missing quotes, commas, or brackets."
        );
      }

      // Validate structure
      if (!Array.isArray(parsed)) {
        throw new Error("Enter a JSON array of form rows.");
      }

      // Basic validation of row structure
      for (const row of parsed) {
        if (!row?.id || !Array.isArray(row.fields)) {
          throw new Error(
            "Each row needs an id and a fields array."
          );
        }
        for (const field of row.fields) {
          if (!field?.id || !field.type || !field.category) {
            throw new Error(
              "Each field needs an id, type, and category."
            );
          }
        }
      }

      const normalizeOptions = (field: any) => {
        if (!Array.isArray(field.options)) return field.options;
        if (field.options.length === 0) return field.options;

        // Legacy: options as string[]
        if (typeof field.options[0] === "string") {
          return (field.options as string[]).map((value, index) => ({
            id: `opt-${index + 1}`,
            value,
            label: value,
          }));
        }

        return (field.options as any[]).map((opt, index) => {
          const label = String(
            opt?.label ?? opt?.value ?? `Option ${index + 1}`
          );
          const value = String(
            opt?.value ?? opt?.label ?? `option${index + 1}`
          );
          return {
            id: String(opt?.id ?? `opt-${index + 1}`),
            value,
            label,
          };
        });
      };

      const normalizedRows = parsed.map((row: any) => ({
        ...row,
        fields: row.fields.map((field: any) => {
          const isSelectOrCombobox =
            field.category === "select" || field.category === "combobox";
          return {
            ...field,
            options: normalizeOptions(field),
            multiple: isSelectOrCombobox
              ? Boolean(field.multiple)
              : field.multiple,
          };
        }),
      }));

      // Import the data
      formV2.rows = normalizedRows;
      setImportJson("");
      onOpenChange(false);

      toast.success("Form imported", {
        description: `Imported ${parsed.length} rows with ${parsed.reduce((acc: number, row: any) => acc + row.fields.length, 0)} fields`,
      });
    } catch (error) {
      importError =
        error instanceof Error ? error.message : "Could not import the form.";
    }
  };

  // Handle file upload
  const handleFileUpload = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];

    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImportJson(e.target?.result as string);
        input.value = "";
      };
      reader.onerror = () => {
        importError = "Could not read the file. Choose it again or paste the JSON.";
        input.value = "";
      };
      reader.readAsText(file);
    }
  };
</script>

<Dialog.Root bind:open {onOpenChange}>
  <Dialog.Content
    class="grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0 sm:max-w-[min(64rem,calc(100%-2rem))] [&_button:not([data-template])]:rounded-full"
  >
    <Dialog.Header class="px-4 pt-5 pb-4 pr-12 sm:px-6 sm:pr-14">
      <Dialog.Title>Import form</Dialog.Title>
      <Dialog.Description>Paste form JSON or choose a .json file.</Dialog.Description>
    </Dialog.Header>

    <div class="min-h-0 overflow-y-auto overscroll-contain px-4 pb-5 sm:px-6">
      <div class="grid min-w-0 gap-5 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div class="min-w-0">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-x-2">
            <label for="import-form-json" class="font-medium">Form JSON</label>
            <div class="flex items-center gap-1">
              {#if importJson}
                <Button variant="ghost" size="sm" onclick={() => setImportJson("")}>Clear</Button>
              {/if}
              <Popover.Root bind:open={schemaPopoverOpen}>
                <Popover.Trigger>
                  {#snippet child({ props })}
                    <Button variant="ghost" size="sm" {...props}>View schema</Button>
                  {/snippet}
                </Popover.Trigger>
                <Popover.Content
                  class="max-h-[min(75dvh,42rem,var(--bits-popover-content-available-height,75dvh))] w-[min(42rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain scrollbar-none [&_button]:rounded-full"
                  align="end"
                >
                  <div class="space-y-4">
                    <div class="space-y-2">
                      <h3 class="text-sm font-semibold">Form JSON schema</h3>
                      <p class="text-xs text-muted-foreground">
                        Supply an array of rows. Each row needs an <code>id</code> and a <code>fields</code> array.
                      </p>
                      <CodeBlock.Root size="sm">
                        <CodeBlock.Content wrap class="scrollbar-none">
                          {#each jsonExampleLines.current as line, index (index)}
                            <CodeBlock.Line code={line} />
                          {/each}
                        </CodeBlock.Content>
                      </CodeBlock.Root>
                    </div>
                    {#each schemaSections as { key, title } (key)}
                      <section class="space-y-2 border-t pt-3">
                        <div class="flex items-center justify-between gap-2">
                          <h4 class="text-sm font-medium">{title}</h4>
                          <Button variant="ghost" size="sm" onclick={() => copySchema(key)}>
                            {copiedSchema === key ? "Copied" : key === "rowType" ? "Copy form structure" : "Copy"}
                          </Button>
                        </div>
                        {#if highlightedSchemas[key]}
                          <div class="text-xs [&_.shiki]:overflow-x-auto [&_.shiki]:rounded-md [&_.shiki]:p-3">
                            <!-- Shiki only renders the static type definitions above. -->
                            {@html highlightedSchemas[key]}
                          </div>
                        {/if}
                      </section>
                    {/each}
                  </div>
                </Popover.Content>
              </Popover.Root>
            </div>
          </div>

          <textarea
            id="import-form-json"
            bind:value={importJson}
            oninput={() => (importError = "")}
            placeholder="Paste your form JSON"
            spellcheck={false}
            aria-invalid={!!importError}
            aria-describedby={importError ? "import-form-error" : undefined}
            class="block h-60 w-full resize-y rounded-md border bg-muted/30 p-3 font-mono text-[13px] scrollbar-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none md:h-80"
          ></textarea>
          {#if importError}
            <p id="import-form-error" role="alert" class="mt-2 text-sm text-destructive">{importError}</p>
          {/if}
        </div>

        <div class="min-w-0 space-y-4 border-t pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-4">
          <input
            bind:this={fileInput}
            type="file"
            accept=".json,application/json"
            onchange={handleFileUpload}
            class="hidden"
          />
          <Button variant="outline" size="sm" class="w-full" onclick={() => fileInput.click()}>
            Choose JSON file
          </Button>

          <div class="space-y-1">
            <h3 class="text-sm font-medium">Templates</h3>
            {#each templateExamples as template (template.name)}
              <button
                type="button"
                data-template
                class="block w-full rounded-md px-3 py-1.5 text-left hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                onclick={() => setImportJson(template.json)}
              >
                <span class="block text-sm font-medium">{template.name}</span>
                <span class="block text-xs text-muted-foreground">{template.description}</span>
              </button>
            {/each}
          </div>

          <div class="space-y-1 border-t pt-3">
            <Button variant="outline" size="sm" onclick={copyPrompt}>
              {#if promptCopied}
                <Check class="size-3.5" />
                Copied
              {:else}
                <Copy class="size-3.5" />
                Copy AI prompt
              {/if}
            </Button>
            <p class="text-xs text-muted-foreground">
              Describe your form in your AI tool, then paste the JSON it returns.
            </p>
          </div>
        </div>
      </div>
    </div>

    <Dialog.Footer class="flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:px-6">
      {#if formV2.rows.length}
        <p class="text-xs text-muted-foreground sm:mr-auto">
          Importing replaces the current form fields.
        </p>
      {/if}
      <div class="flex justify-end gap-2">
        <Button variant="outline" onclick={() => onOpenChange(false)}>Cancel</Button>
        <Button onclick={handleImport} disabled={!importJson.trim()}>Import form</Button>
      </div>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
