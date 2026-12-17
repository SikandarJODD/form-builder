<script lang="ts">
  import { formV2, type InputTypeV2 } from "../state/form-v2.svelte";
  import { globalFormState } from "../state/global-state.svelte";
  import { getOptions } from "../utils/field-code-utils.ts";
  import { ScrollArea } from "#lib/components/ui/scroll-area/index.ts";
  import Button from "#lib/components/ui/button/button.svelte";
  import Input from "#lib/components/ui/input/input.svelte";
  import Label from "#lib/components/ui/label/label.svelte";
  import * as Field from "#lib/components/ui/field/index.ts";
  import Textarea from "#lib/components/ui/textarea/textarea.svelte";
  import Checkbox from "#lib/components/ui/checkbox/checkbox.svelte";
  import Switch from "#lib/components/ui/switch/switch.svelte";
  import * as Select from "#lib/components/ui/select/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import * as Command from "#lib/components/ui/command/index.ts";
  import Slider from "#lib/components/ui/slider/slider.svelte";
  import Eye from "@lucide/svelte/icons/eye";
  import Trash2 from "@lucide/svelte/icons/trash-2";
  import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";
  import AlertCircle from "@lucide/svelte/icons/alert-circle";
  import { toast } from "svelte-sonner";
  // New component imports
  import * as RadioGroup from "#lib/components/ui/radio-group/index.ts";
  import * as InputOTP from "#lib/components/ui/input-otp/index.ts";
  import PhoneInput from "#lib/components/ui/phone-input/phone-input.svelte";
  import { LocationSelector } from "#lib/components/main/location-selector/index.ts";
  import TagsInput from "#lib/components/ui/tags-input/tags-input.svelte";
  import {
    FileDropZone,
    MEGABYTE,
    displaySize,
  } from "#lib/components/ui/file-drop-zone/index.ts";
  import { DatePicker } from "#lib/components/main/date-picker/index.ts";

  // State for validation errors
  let validationErrors: Record<string, string> = $state({});
  let fieldValues: Record<string, any> = $state({});
  let showValidation = $state(false);
  let demoSuccess = $state(false);
  const spa = $derived(globalFormState.mode === "shadcn-spa");

  // State for file uploads in preview (keyed by field id)
  let uploadedFiles: Record<string, File[]> = $state({});

  // State for combobox (keyed by field id)
  let comboboxOpen: Record<string, boolean> = $state({});

  // Sample options for combobox preview
  const comboboxOptions = [
    { value: "option1", label: "Option 1" },
    { value: "option2", label: "Option 2" },
    { value: "option3", label: "Option 3" },
    { value: "option4", label: "Option 4" },
    { value: "option5", label: "Option 5" },
  ];

  // Validate a field
  function validateField(field: any) {
    const value = field.type === "file"
      ? uploadedFiles[field.id]
      : fieldValues[field.id] ?? (spa && field.type === "slider" ? field.min ?? 0 : undefined);

    if (spa && field.disabled) {
      delete validationErrors[field.id];
      return true;
    }

    // Required validation
    if (field.required) {
      // For boolean fields (switch/checkbox), false is a valid value
      const isBooleanField =
        field.category === "switch" || field.category === "checkbox";

      if (isBooleanField) {
        // For boolean fields, only undefined/null means not set
        if (spa ? value !== true : value === undefined || value === null) {
          validationErrors[field.id] = `${field.label} is required`;
          return false;
        }
      } else {
        // For other fields, check for empty values
        if (value === undefined || value === null || value === "" || (spa && Array.isArray(value) && value.length === 0)) {
          validationErrors[field.id] = `${field.label} is required`;
          return false;
        }
      }
    }

    // Email validation
    if (field.type === "email" && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        validationErrors[field.id] = "Invalid email address";
        return false;
      }
    }

    // Number validation
    if (field.type === "number" && value) {
      if (isNaN(value)) {
        validationErrors[field.id] = "Must be a valid number";
        return false;
      }
      if (field.min !== undefined && value < field.min) {
        validationErrors[field.id] = `Minimum value is ${field.min}`;
        return false;
      }
      if (field.max !== undefined && value > field.max) {
        validationErrors[field.id] = `Maximum value is ${field.max}`;
        return false;
      }
    }

    // Password validation (basic)
    if (!spa && field.type === "password" && value && field.required) {
      if (value.length < 8) {
        validationErrors[field.id] = "Password must be at least 8 characters";
        return false;
      }
    }

    if (spa && field.type === "input-otp" && value && !/^\d{6}$/.test(value)) {
      validationErrors[field.id] = "OTP must be 6 digits.";
      return false;
    }

    // Clear error if valid
    delete validationErrors[field.id];
    return true;
  }

  // Handle field value change
  function handleFieldChange(fieldId: string, value: any, field: any) {
    demoSuccess = false;
    fieldValues[fieldId] = value;
    if (showValidation) {
      validateField(field);
    }
  }

  // Test validation (for preview purposes)
  function testValidation() {
    showValidation = true;
    validationErrors = {};

    formV2.allFields.forEach((field) => {
      if (field.category !== "display") {
        validateField(field);
      }
    });

    const errorCount = Object.keys(validationErrors).length;
    if (spa) {
      demoSuccess = errorCount === 0;
      return;
    }
    if (errorCount > 0) {
      toast.error("Validation errors", {
        description: `Found ${errorCount} error(s). Check the form fields.`,
      });
    } else {
      // Format the form data for display
      const filledFields = formV2.allFields
        .filter((f) => {
          if (f.category === "display" || !f.id) return false;

          const value = fieldValues[f.id];
          // Include fields that have been interacted with
          // For booleans, include if explicitly set (even if false)
          const isBooleanField =
            f.category === "switch" || f.category === "checkbox";
          if (isBooleanField) {
            return value !== undefined && value !== null;
          }

          // For other fields, include if not empty
          return value !== undefined && value !== null && value !== "";
        })
        .map((f) => {
          let displayValue = fieldValues[f.id!];

          // Format different value types
          if (typeof displayValue === "boolean") {
            displayValue = displayValue ? "Yes" : "No";
          } else if (Array.isArray(displayValue)) {
            displayValue =
              displayValue.length > 0 ? displayValue.join(", ") : "(empty)";
          } else if (
            typeof displayValue === "object" &&
            displayValue !== null
          ) {
            // Handle location selector and other objects
            if (displayValue.name || displayValue.label) {
              displayValue = displayValue.name || displayValue.label;
            } else {
              displayValue = JSON.stringify(displayValue);
            }
          } else if (displayValue === "") {
            displayValue = "(empty)";
          }

          return `${f.label}: ${displayValue}`;
        });

      // Show success toast with form data
      if (filledFields.length > 0) {
        toast.success("Form validated successfully!", {
          description: filledFields.join("\n"),
          duration: 6000, // Show for 6 seconds so user can read the data
        });
      } else {
        toast.success("Form validated successfully!", {
          description: "No fields filled yet.",
          duration: 4000,
        });
      }

      // Also log to console for reference
      console.log("=== Form Data ===", fieldValues);
    }
  }

  function handleFileUpload(fieldId: string, field: InputTypeV2) {
    return async (files: File[]) => {
      uploadedFiles[fieldId] = [...(uploadedFiles[fieldId] || []), ...files];
      if (spa) handleFieldChange(fieldId, uploadedFiles[fieldId], field);
      toast.success(`Uploaded ${files.length} file(s)`);
    };
  }

  function removeFile(fieldId: string, index: number, field: InputTypeV2) {
    uploadedFiles[fieldId] = uploadedFiles[fieldId].filter(
      (_, i) => i !== index,
    );
    if (spa) handleFieldChange(fieldId, uploadedFiles[fieldId], field);
  }
</script>

<div class="flex h-full flex-col">
  <!-- Panel Header -->
  <div class="border-b px-4 py-3">
    <div class="flex items-center justify-between">
      <div>
        <h3 class="font-semibold text-sm">Preview</h3>
        <p class="text-xs text-muted-foreground">See how your form looks</p>
      </div>
      {#if formV2.allFields.length > 0}
        <Button
          variant="outline"
          size="sm"
          onclick={testValidation}
          class="gap-1.5 rounded-full"
        >
          <AlertCircle class="h-3.5 w-3.5" stroke-width="1.5" />
          <span>Test Validation</span>
        </Button>
      {/if}
    </div>
  </div>

  <!-- Scrollable Preview Content -->
  <ScrollArea class="min-h-0 flex-1">
    {#if formV2.allFields.length === 0}
      <!-- Empty State -->
      <div
        class="flex flex-col items-center justify-center h-64 text-center p-4"
      >
        <div class="rounded-full bg-muted p-4 mb-4">
          <Eye class="h-6 w-6 text-muted-foreground" />
        </div>
        <h4 class="font-medium text-sm mb-1">No preview available</h4>
        <p class="text-xs text-muted-foreground">
          Add fields to see the preview
        </p>
      </div>
    {:else}
      <!-- Form Preview -->
      <form
        class="p-4 space-y-4"
        novalidate={spa}
        onsubmit={(event) => {
          if (!spa) return;
          event.preventDefault();
          testValidation();
        }}
      >
        {#each formV2.rows as row (row.id)}
          <div class="flex gap-4">
            {#each row.fields as field (field.id)}
              <div class={row.fields.length > 1 ? "min-w-0 flex-1" : "w-full"}>
                {#if field.type === "h1"}
                  <h1 class="text-2xl font-bold">{field.label}</h1>
                {:else if field.type === "h2"}
                  <h2 class="text-xl font-semibold">{field.label}</h2>
                {:else if field.type === "h3"}
                  <h3 class="text-lg font-medium">{field.label}</h3>
                {:else if field.type === "desc"}
                  <p class="text-sm text-muted-foreground">{field.label}</p>
                {:else if field.type === "separator"}
                  <hr class="my-2" />
                {:else if field.type === "text" || field.type === "email" || field.type === "password" || field.type === "number"}
                  <div class="space-y-1.5">
                    <Label>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <Input
                      type={field.type}
                      placeholder={field.placeholder}
                      disabled={field.disabled}
                      value={field.id ? fieldValues[field.id] || "" : ""}
                      oninput={(e) =>
                        field.id &&
                        handleFieldChange(
                          field.id,
                          e.currentTarget.value,
                          field,
                        )}
                      class={field.id && validationErrors[field.id]
                        ? "border-destructive"
                        : ""}
                    />
                    {#if field.id && validationErrors[field.id]}
                      <p
                        class="text-xs text-destructive flex items-center gap-1"
                      >
                        <AlertCircle class="h-3 w-3" />
                        {validationErrors[field.id]}
                      </p>
                    {:else if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else if field.type === "textarea"}
                  <div class="space-y-1.5">
                    <Label>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <Textarea
                      placeholder={field.placeholder}
                      disabled={field.disabled}
                      value={field.id ? fieldValues[field.id] || "" : ""}
                      oninput={(e) =>
                        field.id &&
                        handleFieldChange(
                          field.id,
                          e.currentTarget.value,
                          field,
                        )}
                      class={field.id && validationErrors[field.id]
                        ? "border-destructive"
                        : ""}
                    />
                    {#if field.id && validationErrors[field.id]}
                      <p
                        class="text-xs text-destructive flex items-center gap-1"
                      >
                        <AlertCircle class="h-3 w-3" />
                        {validationErrors[field.id]}
                      </p>
                    {:else if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else if globalFormState.mode !== "remote" && (field.category === "checkbox" || field.category === "switch")}
                  {@const isSwitch = field.category === "switch"}
                  {@const Control = isSwitch ? Switch : Checkbox}
                  {@const controlId = `preview-${field.category}-${field.id}`}
                  {@const controlError = field.id ? validationErrors[field.id] : undefined}
                  {#snippet toggle()}
                    <Control
                      id={controlId}
                      name={field.named_id}
                      disabled={field.disabled}
                      checked={field.id ? fieldValues[field.id] || false : false}
                      onCheckedChange={(checked) =>
                        field.id && handleFieldChange(field.id, checked, field)}
                      aria-invalid={Boolean(controlError)}
                      aria-labelledby={`${controlId}-title`}
                      aria-describedby={[
                        field.description && `${controlId}-description`,
                        controlError && `${controlId}-error`,
                      ].filter(Boolean).join(" ") || undefined}
                    />
                  {/snippet}
                  <div class="space-y-1.5">
                    <Field.Label for={controlId}>
                      <Field.Field
                        orientation="horizontal"
                        data-disabled={field.disabled || undefined}
                        data-invalid={Boolean(controlError) || undefined}
                      >
                        {#if !isSwitch}{@render toggle()}{/if}
                        <Field.Content>
                          <Field.Title id={`${controlId}-title`}>{field.label}</Field.Title>
                          {#if field.description}
                            <Field.Description id={`${controlId}-description`}>
                              {field.description}
                            </Field.Description>
                          {/if}
                        </Field.Content>
                        {#if isSwitch}{@render toggle()}{/if}
                      </Field.Field>
                    </Field.Label>
                    {#if controlError}
                      <Field.Error id={`${controlId}-error`}>{controlError}</Field.Error>
                    {/if}
                  </div>
                {:else if field.category === "checkbox"}
                  {@const checkboxId = `preview-checkbox-${field.id}`}
                  {@const checkboxError = field.id ? validationErrors[field.id] : undefined}
                  <div class="flex items-start gap-2 p-4 border rounded-lg">
                    <Checkbox
                      id={checkboxId}
                      disabled={field.disabled}
                      checked={field.id ? fieldValues[field.id] || false : false}
                      onCheckedChange={(checked) =>
                        field.id && handleFieldChange(field.id, checked, field)}
                    />
                    <div class="flex-1">
                      <Label for={checkboxId}>{field.label}</Label>
                      {#if checkboxError}
                        <p class="text-xs text-destructive flex items-center gap-1 mt-1">
                          <AlertCircle class="h-3 w-3" />
                          {checkboxError}
                        </p>
                      {:else if field.description}
                        <p class="text-xs text-muted-foreground">{field.description}</p>
                      {/if}
                    </div>
                  </div>
                {:else if field.category === "switch"}
                  <div
                    class="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div class="flex-1">
                      <Label>{field.label}</Label>
                      {#if field.id && validationErrors[field.id]}
                        <p
                          class="text-xs text-destructive flex items-center gap-1 mt-1"
                        >
                          <AlertCircle class="h-3 w-3" />
                          {validationErrors[field.id]}
                        </p>
                      {:else if field.description}
                        <p class="text-xs text-muted-foreground">
                          {field.description}
                        </p>
                      {/if}
                    </div>
                    <Switch
                      disabled={field.disabled}
                      checked={field.id
                        ? fieldValues[field.id] || false
                        : false}
                      onCheckedChange={(checked) =>
                        field.id && handleFieldChange(field.id, checked, field)}
                    />
                  </div>
                {:else if field.type === "select"}
                  {@const fieldId = field.id ?? ""}
                  {@const triggerId = `preview-select-${fieldId}`}
                  {@const options = getOptions(field)}
                  {@const selected = fieldValues[fieldId]}
                  <div class="space-y-1.5">
                    <Label for={triggerId}>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <Select.Root
                      {...(field.multiple
                        ? {
                            type: "multiple" as const,
                            value: Array.isArray(selected) ? selected : [],
                            onValueChange: (value: string[]) => handleFieldChange(fieldId, value, field),
                          }
                        : {
                            type: "single" as const,
                            value: typeof selected === "string" ? selected : "",
                            onValueChange: (value: string) => handleFieldChange(fieldId, value, field),
                          })}
                    >
                      <Select.Trigger id={triggerId} class="w-full" disabled={field.disabled} aria-invalid={!!validationErrors[fieldId]}>
                        <span class="truncate">
                          {options.filter((option) =>
                            Array.isArray(selected) ? selected.includes(option.value) : selected === option.value,
                          ).map((option) => option.label).join(", ") || field.placeholder || "Select..."}
                        </span>
                      </Select.Trigger>
                      <Select.Content align="start">
                        {#each options as option, index (index)}
                          <Select.Item value={option.value} label={option.label} />
                        {/each}
                      </Select.Content>
                    </Select.Root>
                    {#if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else if field.type === "combobox"}
                  {@const fieldId = field.id ?? ""}
                  {@const triggerId = `preview-combobox-${fieldId}`}
                  {@const value = fieldValues[fieldId]}
                  {@const selected = Array.isArray(value) ? value : [value]}
                  {@const options =
                    field.options && field.options.length > 0
                      ? field.options
                      : comboboxOptions}
                  <div class="space-y-1.5">
                    <Label for={triggerId}>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <Popover.Root
                      open={comboboxOpen[fieldId] ?? false}
                      onOpenChange={(isOpen) =>
                        (comboboxOpen[fieldId] = isOpen)}
                    >
                      <Popover.Trigger id={triggerId}>
                        {#snippet child({ props })}
                          <Button
                            {...props}
                            type="button"
                            variant="outline"
                            role="combobox"
                            aria-expanded={comboboxOpen[fieldId] ?? false}
                            disabled={field.disabled}
                            class="w-full justify-between text-left"
                          >
                            <span class="truncate">
                              {options.filter((option) => selected.includes(option.value))
                                .map((option) => option.label).join(", ") || field.placeholder || "Select..."}
                            </span>
                            <ChevronsUpDown
                              class="size-4 shrink-0 opacity-50"
                              aria-hidden="true"
                            />
                          </Button>
                        {/snippet}
                      </Popover.Trigger>
                      <Popover.Content
                        align="start"
                        class="w-(--bits-popover-anchor-width) max-w-(--bits-popover-content-available-width) p-0"
                      >
                        <Command.Root>
                          <Command.Input placeholder="Search..." />
                          <Command.List>
                            <Command.Empty>No option found.</Command.Empty>
                            <Command.Group>
                              {#each options as option, index (index)}
                                <Command.Item
                                  value={option.value}
                                  keywords={[option.label]}
                                  data-checked={selected.includes(option.value)}
                                  onSelect={() => {
                                    if (field.multiple) {
                                      const next = selected.includes(option.value)
                                        ? selected.filter((value: string) => value !== option.value)
                                        : [...selected, option.value];
                                      handleFieldChange(fieldId, next, field);
                                    } else {
                                      handleFieldChange(fieldId, option.value, field);
                                      comboboxOpen[fieldId] = false;
                                    }
                                  }}
                                >
                                  <span class="truncate">{option.label}</span>
                                </Command.Item>
                              {/each}
                            </Command.Group>
                          </Command.List>
                        </Command.Root>
                      </Popover.Content>
                    </Popover.Root>
                    {#if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else if field.type === "slider"}
                  {@const fieldId = field.id ?? ""}
                  <div class="space-y-3">
                    <Label>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <Slider
                      type="single"
                      disabled={field.disabled}
                      value={fieldValues[fieldId] ?? (spa ? field.min ?? 0 : 50)}
                      min={field.min ?? 0}
                      max={field.max ?? 100}
                      onValueChange={(value) => handleFieldChange(fieldId, value, field)}
                    />
                    {#if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else if field.type === "radio"}
                  {@const fieldId = field.id ?? ""}
                  {@const groupId = `preview-radio-${fieldId}`}
                  {@const options = getOptions(field)}
                  {@const radioError = validationErrors[fieldId]}
                  {#snippet radioOptions(shadcn: boolean)}
                    <RadioGroup.Root
                      disabled={field.disabled}
                      value={fieldValues[fieldId] ?? (shadcn ? "" : options[0]?.value ?? "")}
                      onValueChange={(value) => handleFieldChange(fieldId, value, field)}
                      aria-labelledby={shadcn ? `${groupId}-legend` : undefined}
                      aria-required={shadcn && field.required ? true : undefined}
                      aria-invalid={shadcn && Boolean(radioError)}
                      aria-describedby={shadcn ? [
                        field.description && `${groupId}-description`,
                        radioError && `${groupId}-error`,
                      ].filter(Boolean).join(" ") || undefined : undefined}
                    >
                      {#each options as option, index (index)}
                        {@const optionId = `${groupId}-${index}`}
                        {#if shadcn}
                          <Field.Field orientation="horizontal">
                            <RadioGroup.Item value={option.value} id={optionId} />
                            <Field.Label for={optionId} class="font-normal">{option.label}</Field.Label>
                          </Field.Field>
                        {:else}
                          <div class="flex items-center space-x-2">
                            <RadioGroup.Item value={option.value} id={optionId} />
                            <Label for={optionId}>{option.label}</Label>
                          </div>
                        {/if}
                      {/each}
                    </RadioGroup.Root>
                  {/snippet}
                  {#if globalFormState.mode !== "remote"}
                    <Field.Set class="w-full min-w-0 max-w-xs">
                      <Field.Legend id={`${groupId}-legend`} variant="label">
                        {field.label}
                        {#if field.required}<span class="text-destructive" aria-hidden="true">*</span>{/if}
                      </Field.Legend>
                      {#if field.description}
                        <Field.Description id={`${groupId}-description`}>{field.description}</Field.Description>
                      {/if}
                      {@render radioOptions(true)}
                      {#if radioError}<Field.Error id={`${groupId}-error`}>{radioError}</Field.Error>{/if}
                    </Field.Set>
                  {:else}
                    <div class="space-y-2">
                      <Label>
                        {field.label}
                        {#if field.required}<span class="text-destructive">*</span>{/if}
                      </Label>
                      {@render radioOptions(false)}
                      {#if field.description}<p class="text-xs text-muted-foreground">{field.description}</p>{/if}
                    </div>
                  {/if}
                {:else if field.type === "date-picker"}
                  {@const fieldId = field.id ?? ""}
                  {@const triggerId = `preview-date-${fieldId}`}
                  <div class="space-y-1.5">
                    <Label for={triggerId}>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <DatePicker
                      id={triggerId}
                      placeholder={field.placeholder}
                      disabled={field.disabled}
                      onValueChange={(date) =>
                        handleFieldChange(fieldId, date?.toString(), field)}
                    />
                    {#if validationErrors[fieldId]}
                      <p class="text-xs text-destructive">
                        {validationErrors[fieldId]}
                      </p>
                    {:else if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else if field.type === "input-otp"}
                  {@const fieldId = field.id ?? ""}
                  <div class="space-y-1.5">
                    <Label>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <InputOTP.Root maxlength={6} disabled={field.disabled}
                      onValueChange={(value) => handleFieldChange(fieldId, value, field)}>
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
                    {#if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else if field.type === "phone"}
                  {@const fieldId = field.id ?? ""}
                  <div class="space-y-1.5">
                    <Label>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <PhoneInput
                      country="IN"
                      placeholder={field.placeholder || "Enter phone number"}
                      disabled={field.disabled}
                      bind:value={
                        () => fieldValues[fieldId] ?? "",
                        (value) => handleFieldChange(fieldId, value, field)
                      }
                    />
                    {#if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else if field.type === "location-input"}
                  {@const fieldId = field.id ?? ""}
                  <div class="space-y-1.5">
                    <Label>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <LocationSelector
                      disabled={field.disabled}
                      onCountryChange={(country) =>
                        handleFieldChange(fieldId, country?.name, field)}
                    />
                    {#if validationErrors[fieldId]}
                      <p class="text-xs text-destructive">
                        {validationErrors[fieldId]}
                      </p>
                    {:else if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else if field.type === "tags-input"}
                  {@const fieldId = field.id ?? ""}
                  <div class="space-y-1.5">
                    <Label>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <TagsInput
                      placeholder={field.placeholder || "Add tag..."}
                      disabled={field.disabled}
                      bind:value={
                        () => fieldValues[fieldId] ?? [],
                        (value) => handleFieldChange(fieldId, value, field)
                      }
                    />
                    {#if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else if field.type === "file"}
                  {@const fieldId = field.id ?? ""}
                  <div class="space-y-1.5">
                    <Label>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <FileDropZone
                      onUpload={handleFileUpload(fieldId, field)}
                      disabled={field.disabled}
                      maxFileSize={10 * MEGABYTE}
                      accept="image/*"
                      maxFiles={4}
                      fileCount={uploadedFiles[fieldId]?.length ?? 0}
                      onFileRejected={({ reason }) => toast.error(reason)}
                    />
                    <!-- Display uploaded files -->
                    {#if uploadedFiles[fieldId]?.length}
                      <div class="space-y-2 mt-2">
                        {#each uploadedFiles[fieldId] as file, i}
                          <div
                            class="flex items-center justify-between p-2 bg-muted rounded-md text-sm"
                          >
                            <span class="truncate flex-1">{file.name}</span>
                            <span class="text-muted-foreground mx-2">
                              {displaySize(file.size)}
                            </span>
                            <button
                              type="button"
                              onclick={() => removeFile(fieldId, i, field)}
                              class="text-destructive hover:text-destructive/80"
                            >
                              <Trash2 class="h-4 w-4" />
                            </button>
                          </div>
                        {/each}
                      </div>
                    {/if}
                    {#if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {:else}
                  <!-- Generic fallback for other field types -->
                  <div class="space-y-1.5">
                    <Label>
                      {field.label}
                      {#if field.required}<span class="text-destructive">
                          *
                        </span>{/if}
                    </Label>
                    <Input
                      placeholder={field.placeholder}
                      disabled={field.disabled}
                    />
                    {#if field.description}
                      <p class="text-xs text-muted-foreground">
                        {field.description}
                      </p>
                    {/if}
                  </div>
                {/if}
                {#if spa && field.id && validationErrors[field.id] && ['select', 'combobox', 'slider', 'input-otp', 'phone', 'tags-input', 'file'].includes(field.type)}
                  <p role="alert" class="mt-1 text-xs text-destructive">{validationErrors[field.id]}</p>
                {/if}
              </div>
            {/each}
          </div>
        {/each}

        <!-- Submit Button -->
        {#if formV2.allFields.length > 0}
          <Button type="submit" class="w-full">Submit</Button>
        {/if}
        {#if spa && demoSuccess}
          <p role="status" class="text-sm">Demo validation passed.</p>
        {/if}
      </form>
    {/if}
  </ScrollArea>
</div>
