<script lang="ts">
  import { formV2 } from "../state/form-v2.svelte";
  import { ScrollArea } from "#lib/components/ui/scroll-area/index.ts";
  import Button from "#lib/components/ui/button/button.svelte";
  import * as Accordion from "#lib/components/ui/accordion/index.ts";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import Input from "#lib/components/ui/input/input.svelte";
  import Label from "#lib/components/ui/label/label.svelte";
  import Checkbox from "#lib/components/ui/checkbox/checkbox.svelte";
  import { flip } from "svelte/animate";
  import { dragHandleZone, dragHandle } from "svelte-dnd-action";
  import Trash2 from "@lucide/svelte/icons/trash-2";
  import Plus from "@lucide/svelte/icons/plus";
  import GripVertical from "@lucide/svelte/icons/grip-vertical";
  import Ungroup from "@lucide/svelte/icons/ungroup";
  import ArrowLeftRight from "@lucide/svelte/icons/arrow-left-right";
  import Pencil from "@lucide/svelte/icons/pencil";
  import Check from "@lucide/svelte/icons/check";
  import X from "@lucide/svelte/icons/x";
  import type { InputType } from "#lib/form-field.ts";
  import type { InputTypeV2 } from "../state/form-v2.svelte";

  /*
  // Field Icons
  import TextCursorInput from "@lucide/svelte/icons/text-cursor-input";
  import Mail from "@lucide/svelte/icons/mail";
  import Lock from "@lucide/svelte/icons/lock";
  import Hash from "@lucide/svelte/icons/hash";
  import AlignLeft from "@lucide/svelte/icons/align-left";
  import ToggleLeft from "@lucide/svelte/icons/toggle-left";
  import CheckSquare from "@lucide/svelte/icons/check-square";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import Circle from "@lucide/svelte/icons/circle";
  import Calendar from "@lucide/svelte/icons/calendar";
  import SlidersHorizontal from "@lucide/svelte/icons/sliders-horizontal";
  import Keyboard from "@lucide/svelte/icons/keyboard";
  import Phone from "@lucide/svelte/icons/phone";
  import Search from "@lucide/svelte/icons/search";
  import Tags from "@lucide/svelte/icons/tags";
  import Upload from "@lucide/svelte/icons/upload";
  import MapPin from "@lucide/svelte/icons/map-pin";
  // Display Icons
  import Heading1 from "@lucide/svelte/icons/heading-1";
  import Heading2 from "@lucide/svelte/icons/heading-2";
  import Heading3 from "@lucide/svelte/icons/heading-3";
  import Text from "@lucide/svelte/icons/text";
  import SeparatorHorizontal from "@lucide/svelte/icons/separator-horizontal";

  // Map field types to icons
  const getFieldIcon = (category: string) => {
    const iconMap: Record<string, typeof TextCursorInput> = {
      text: TextCursorInput,
      email: Mail,
      password: Lock,
      number: Hash,
      textarea: AlignLeft,
      switch: ToggleLeft,
      checkbox: CheckSquare,
      select: ChevronDown,
      radio: Circle,
      "date-picker": Calendar,
      slider: SlidersHorizontal,
      "input-otp": Keyboard,
      phone: Phone,
      combobox: Search,
      "tags-input": Tags,
      file: Upload,
      "location-input": MapPin,
      // Display elements
      h1: Heading1,
      h2: Heading2,
      h3: Heading3,
      desc: Text,
      separator: SeparatorHorizontal,
      display: Text,
    };
    return iconMap[category] || TextCursorInput;
  };
  */

  const handleDeleteField = (fieldId: string) => {
    formV2.removeField(fieldId);
  };

  const handleUpdateField = (
    fieldId: string,
    key: keyof InputTypeV2,
    value: unknown,
  ) => {
    formV2.updateField(fieldId, { [key]: value });
  };

  const handleAddSideBySide = (rowId: string, field: InputType) => {
    formV2.addFieldToRow(rowId, field);
  };

  const handleUngroup = (rowId: string) => {
    formV2.ungroupRow(rowId);
  };

  // Drag and drop configuration
  const flipDurationMs = 200;

  // Track which row's popover is open
  let openPopoverId = $state<string | null>(null);

  // Track which option is being edited
  let editingOption = $state<{ fieldId: string; optionId: string } | null>(
    null,
  );
  let editOptionValue = $state("");
  let editOptionLabel = $state("");
</script>

<div class="flex h-full flex-col">
  <!-- Panel Header -->
  <div class="border-b px-4 py-3">
    <h3 class="font-semibold text-sm">Editor</h3>
    <p class="text-xs text-muted-foreground">Design your form elements</p>
  </div>

  <!-- Scrollable Editor Content -->
  <ScrollArea class="min-h-0 flex-1 no-scrollbar" scrollbarYClasses="hidden">
    {#if formV2.rows.length === 0}
      <!-- Empty State -->
      <div
        class="flex flex-col items-center justify-center h-64 text-center p-4"
      >
        <div class="rounded-full bg-muted p-4 mb-4">
          <Plus class="h-6 w-6 text-muted-foreground" />
        </div>
        <h4 class="font-medium text-sm mb-1">No fields added</h4>
        <p class="text-xs text-muted-foreground">
          Click on fields from the left panel to add them
        </p>
      </div>
    {:else}
      <!-- Field Rows - Drag & Drop Zone -->
      <div
        class="p-3 space-y-2 no-scrollbar scroll-fade"
        use:dragHandleZone={{
          items: formV2.rows,
          flipDurationMs,
          dropTargetStyle: {},
          type: "field-rows",
        }}
        onconsider={formV2.handleDndConsider}
        onfinalize={formV2.handleDndFinalize}
      >
        {#each formV2.rows as row (row.id)}
          <!-- Row Container - supports side-by-side fields -->
          <div
            class={[
              "border border-dashed overflow-hidden rounded-lg bg-card transition-shadow",
              row.fields.length > 1 && "p-2",
            ]}
            animate:flip={{ duration: flipDurationMs }}
          >
            {#if row.fields.length > 1}
              <!-- Row Header with Ungroup & Drag Handle -->
              <div class="flex items-center justify-between pb-2 mb-2 border-b">
                <div class="flex items-center gap-2">
                  <button
                    use:dragHandle
                    aria-label="drag-handle for row {row.id}"
                    class="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none"
                  >
                    <GripVertical class="h-4 w-4" />
                  </button>
                  <span class="text-xs text-muted-foreground">
                    Side-by-side fields
                  </span>
                </div>
                <div class="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    class="text-muted-foreground"
                    onclick={() => formV2.swapFieldsInRow(row.id)}
                    title="Swap field positions"
                  >
                    <ArrowLeftRight class="size-3" data-icon="inline-start" />
                    Swap
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    class="text-muted-foreground"
                    onclick={() => handleUngroup(row.id)}
                  >
                    <Ungroup class="size-3" data-icon="inline-start" />
                    Ungroup
                  </Button>
                </div>
              </div>
            {/if}
            <div class={["gap-2", row.fields.length > 1 && "grid grid-cols-2"]}>
              {#each row.fields as field (field.id)}
                {@const isDisplay = field.category === "display"}
                <!-- {@const FieldIcon = getFieldIcon(
                  isDisplay ? field.type : field.category,
                )} -->
                <div
                  class={[
                    "",
                    row.fields.length > 1 &&
                      "border overflow-hidden rounded-lg bg-background",
                  ]}
                >
                  <!-- Field Header -->
                  <div class="flex items-center gap-2 p-3">
                    {#if row.fields.length === 1}
                      <!-- Drag handle for single field rows -->
                      <button
                        use:dragHandle
                        aria-label="drag-handle for {field.name}"
                        class="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none"
                      >
                        <GripVertical class="h-4 w-4" />
                      </button>
                    {/if}
                    <!-- <FieldIcon class="h-4 w-4 text-muted-foreground" /> -->
                    <span class="flex-1 text-sm font-medium truncate">
                      {isDisplay ? field.name : field.label || field.name}
                    </span>
                    <div class="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onclick={() => handleDeleteField(field.id!)}
                        class="h-7 w-7 text-destructive hover:text-destructive"
                      >
                        <Trash2 class="h-3.5 w-3.5" />
                      </Button>
                      {#if !isDisplay && row.fields.length < 2}
                        <!-- Popover for adding side-by-side field -->
                        <Popover.Root
                          bind:open={
                            () => openPopoverId === row.id,
                            (v) => (openPopoverId = v ? row.id : null)
                          }
                        >
                          <Popover.Trigger>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              class="h-7 w-7"
                              title="Add side-by-side field"
                            >
                              <Plus class="h-3.5 w-3.5" />
                            </Button>
                          </Popover.Trigger>
                          <Popover.Content
                            class="w-56 p-2"
                            align="end"
                            side="bottom"
                          >
                            <div class="space-y-2">
                              <p
                                class="text-xs font-medium text-muted-foreground px-1"
                              >
                                Select field to add
                              </p>
                              <ScrollArea class="h-48">
                                <div class="space-y-0.5">
                                  {#each formV2.availableFields as fieldOption}
                                    <!-- {@const FieldOptionIcon = getFieldIcon(
                                      fieldOption.category,
                                    )} -->
                                    <button
                                      class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-accent transition-colors text-left"
                                      data-s-event={`field:selected:${fieldOption.category}`}
                                      onclick={() => {
                                        handleAddSideBySide(
                                          row.id,
                                          fieldOption,
                                        );
                                        openPopoverId = null;
                                      }}
                                    >
                                      <!-- <FieldOptionIcon
                                        class="h-3.5 w-3.5 text-muted-foreground"
                                      /> -->
                                      <span>{fieldOption.name}</span>
                                    </button>
                                  {/each}
                                </div>
                              </ScrollArea>
                            </div>
                          </Popover.Content>
                        </Popover.Root>
                      {/if}
                    </div>
                  </div>

                  {#if field.type !== "separator"}
                    <!-- Field Customization (Accordion) -->
                    <Accordion.Root type="single" class="w-full ">
                      <Accordion.Item
                        value="customize"
                        class="border-none cursor-pointer"
                      >
                        <Accordion.Trigger
                          class="px-3 py-3 bg-secondary text-xs hover:no-underline cursor-pointer"
                        >
                          Customize Field
                        </Accordion.Trigger>
                        <Accordion.Content class="px-3 pb-0 pt-2">
                          <div class="@container space-y-3">
                            <div
                              class={[
                                "grid gap-3",
                                !isDisplay && "@min-[16rem]:grid-cols-2",
                              ]}
                            >
                              <!-- Label -->
                              <div class="space-y-1.5">
                                <Label class="text-xs">Label</Label>
                                <Input
                                  value={field.label}
                                  oninput={(e) =>
                                    handleUpdateField(
                                      field.id!,
                                      "label",
                                      e.currentTarget.value,
                                    )}
                                  placeholder="Field label"
                                  class="h-8 text-sm"
                                />
                              </div>

                              {#if !isDisplay}
                                <!-- Name (ID) -->
                                <div class="space-y-1.5">
                                  <Label class="text-xs">Name (ID)</Label>
                                  <Input
                                    value={field.named_id}
                                    oninput={(e) =>
                                      handleUpdateField(
                                        field.id!,
                                        "named_id",
                                        e.currentTarget.value,
                                      )}
                                    placeholder="field_name"
                                    class="h-8 text-sm font-mono"
                                  />
                                </div>
                              {/if}
                            </div>

                            {#if !isDisplay}
                              {#if !["switch", "checkbox", "location-input", "input-otp", "slider", "radio"].includes(field.category)}
                                <!-- Placeholder -->
                                <div class="space-y-1.5">
                                  <Label class="text-xs">Placeholder</Label>
                                  <Input
                                    value={field.placeholder}
                                    oninput={(e) =>
                                      handleUpdateField(
                                        field.id!,
                                        "placeholder",
                                        e.currentTarget.value,
                                      )}
                                    placeholder="Enter placeholder"
                                    class="h-8 text-sm"
                                  />
                                </div>
                              {/if}

                              <!-- Description -->
                              <div class="space-y-1.5">
                                <Label class="text-xs">Description</Label>
                                <Input
                                  value={field.description}
                                  oninput={(e) =>
                                    handleUpdateField(
                                      field.id!,
                                      "description",
                                      e.currentTarget.value,
                                    )}
                                  placeholder="Field description"
                                  class="h-8 text-sm"
                                />
                              </div>
                            {/if}

                            <!-- Options Editor for select, combobox, radio -->
                            {#if field.category === "select" || field.category === "combobox" || field.category === "radio"}
                              <div class="space-y-2 pt-3 border-t mt-3">
                                <div
                                  class="flex items-center justify-between mb-3"
                                >
                                  <Label class="text-xs font-semibold">
                                    Options
                                  </Label>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    class="h-7 text-xs gap-1.5"
                                    onclick={() => formV2.addOption(field.id!)}
                                  >
                                    <Plus class="h-3.5 w-3.5" />
                                    Add Option
                                  </Button>
                                </div>

                                {#if field.options && field.options.length > 0}
                                  <div
                                    class="space-y-2"
                                    use:dragHandleZone={{
                                      items: field.options,
                                      flipDurationMs: 200,
                                      dropTargetStyle: {},
                                      type: `options-${field.id}`,
                                    }}
                                    onconsider={(e) => {
                                      formV2.reorderOptions(
                                        field.id!,
                                        e.detail.items,
                                      );
                                    }}
                                    onfinalize={(e) => {
                                      formV2.reorderOptions(
                                        field.id!,
                                        e.detail.items,
                                      );
                                    }}
                                  >
                                    {#each field.options as option (option.id)}
                                      <div
                                        class="group flex items-start gap-2 p-2.5 border rounded-lg bg-card hover:bg-accent/50 transition-colors"
                                        animate:flip={{ duration: 200 }}
                                      >
                                        <button
                                          use:dragHandle
                                          aria-label="drag-handle for option {option.label}"
                                          class="mt-0.5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none"
                                        >
                                          <GripVertical class="h-4 w-4" />
                                        </button>

                                        <div class="flex-1 min-w-0">
                                          {#if editingOption?.fieldId === field.id && editingOption?.optionId === option.id}
                                            <!-- Edit Mode -->
                                            <div class="flex flex-col gap-1.5">
                                              <!-- <div
                                                class="flex items-center gap-1.5 text-xs text-muted-foreground"
                                              >
                                                <div class="flex-1">Label</div>
                                                <div class="w-24">Value</div>
                                              </div> -->
                                              <!-- <div
                                                class="flex items-center gap-1.5"
                                              >
                                                <Input
                                                  value={editOptionLabel}
                                                  oninput={(e) =>
                                                    (editOptionLabel =
                                                      e.currentTarget.value)}
                                                  placeholder="Option 1"
                                                  class="h-8 text-sm flex-1"
                                                  autofocus
                                                />
                                                <Input
                                                  value={editOptionValue}
                                                  oninput={(e) =>
                                                    (editOptionValue =
                                                      e.currentTarget.value)}
                                                  placeholder="1"
                                                  class="h-8 text-sm font-mono w-24"
                                                />
                                                <Button
                                                  variant="ghost"
                                                  size="icon"
                                                  class="h-8 w-8 shrink-0"
                                                  onclick={() => {
                                                    formV2.updateOption(
                                                      field.id!,
                                                      option.id,
                                                      {
                                                        label: editOptionLabel,
                                                        value: editOptionValue,
                                                      }
                                                    );
                                                    editingOption = null;
                                                  }}
                                                >
                                                  <Check class="h-4 w-4" />
                                                </Button>
                                                <Button
                                                  variant="ghost"
                                                  size="icon"
                                                  class="h-8 w-8 shrink-0"
                                                  onclick={() =>
                                                    (editingOption = null)}
                                                >
                                                  <X class="h-4 w-4" />
                                                </Button>
                                              </div> -->
                                              <div
                                                class="grid grid-cols-[2fr_2fr_auto] gap-1.5"
                                              >
                                                <div>
                                                  <div class="flex-1 mb-0.5">
                                                    Label
                                                  </div>
                                                  <Input
                                                    value={editOptionLabel}
                                                    oninput={(e) =>
                                                      (editOptionLabel =
                                                        e.currentTarget.value)}
                                                    placeholder="Option 1"
                                                    class="h-8 text-sm flex-1"
                                                    autofocus
                                                  />
                                                </div>
                                                <div>
                                                  <div class="flex-1 mb-0.5">
                                                    Value
                                                  </div>
                                                  <Input
                                                    value={editOptionValue}
                                                    oninput={(e) =>
                                                      (editOptionValue =
                                                        e.currentTarget.value)}
                                                    placeholder="1"
                                                    class="h-8 text-sm font-mono w-full"
                                                  />
                                                </div>
                                                <div
                                                  class="flex items-end gap-1 justify-end"
                                                >
                                                  <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    class="h-8 w-8 shrink-0"
                                                    onclick={() => {
                                                      formV2.updateOption(
                                                        field.id!,
                                                        option.id,
                                                        {
                                                          label:
                                                            editOptionLabel,
                                                          value:
                                                            editOptionValue,
                                                        },
                                                      );
                                                      editingOption = null;
                                                    }}
                                                  >
                                                    <Check class="h-4 w-4" />
                                                  </Button>
                                                  <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    class="h-8 w-8 shrink-0"
                                                    onclick={() =>
                                                      (editingOption = null)}
                                                  >
                                                    <X class="h-4 w-4" />
                                                  </Button>
                                                </div>
                                              </div>
                                            </div>
                                          {:else}
                                            <!-- Display Mode -->
                                            <div class="space-y-0.5">
                                              <div
                                                class="text-sm font-medium truncate"
                                              >
                                                {option.label}
                                              </div>
                                              <div
                                                class="text-xs text-muted-foreground font-mono"
                                              >
                                                Value: {option.value}
                                              </div>
                                            </div>
                                          {/if}
                                        </div>

                                        {#if !editingOption || editingOption?.optionId !== option.id}
                                          <div
                                            class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                          >
                                            <Button
                                              variant="ghost"
                                              size="icon-sm"
                                              class="h-7 w-7"
                                              onclick={() => {
                                                editingOption = {
                                                  fieldId: field.id!,
                                                  optionId: option.id,
                                                };
                                                editOptionLabel = option.label;
                                                editOptionValue = option.value;
                                              }}
                                              title="Edit option"
                                            >
                                              <Pencil class="h-3.5 w-3.5" />
                                            </Button>
                                            <Button
                                              variant="ghost"
                                              size="icon-sm"
                                              class="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                                              onclick={() =>
                                                formV2.deleteOption(
                                                  field.id!,
                                                  option.id,
                                                )}
                                              title="Delete option"
                                            >
                                              <Trash2 class="h-3.5 w-3.5" />
                                            </Button>
                                          </div>
                                        {/if}
                                      </div>
                                    {/each}
                                  </div>
                                {:else}
                                  <div
                                    class="text-xs text-muted-foreground text-center py-3 border rounded-lg bg-muted/30"
                                  >
                                    No options added yet
                                  </div>
                                {/if}
                              </div>
                            {/if}

                            {#if field.category === "select" || field.category === "combobox"}
                              <div
                                class="flex items-center gap-2 pt-3 border-t mt-3"
                              >
                                <Checkbox
                                  id={`multiple-${field.id}`}
                                  class="cursor-pointer"
                                  checked={field.multiple ?? false}
                                  onCheckedChange={(checked) =>
                                    handleUpdateField(
                                      field.id!,
                                      "multiple",
                                      checked,
                                    )}
                                />
                                <Label
                                  class="cursor-pointer text-xs"
                                  for={`multiple-${field.id}`}
                                >
                                  Multiple
                                </Label>
                              </div>
                            {/if}

                            {#if !isDisplay}
                              <div class="flex gap-4 pt-3 border-t mt-3">
                                <div class="flex items-center gap-2">
                                  <Checkbox
                                    id={`required-${field.id}`}
                                    class="cursor-pointer"
                                    checked={field.required ?? false}
                                    onCheckedChange={(checked) =>
                                      handleUpdateField(
                                        field.id!,
                                        "required",
                                        checked,
                                      )}
                                  />
                                  <Label
                                    class="cursor-pointer text-xs"
                                    for={`required-${field.id}`}
                                  >
                                    Required
                                  </Label>
                                </div>
                                {#if field.category !== "tags-input"}
                                  <div class="flex items-center gap-2">
                                    <Checkbox
                                      id={`disabled-${field.id}`}
                                      class="cursor-pointer"
                                      checked={field.disabled ?? false}
                                      onCheckedChange={(checked) =>
                                        handleUpdateField(
                                          field.id!,
                                          "disabled",
                                          checked,
                                        )}
                                    />
                                    <Label
                                      class="cursor-pointer text-xs"
                                      for={`disabled-${field.id}`}
                                    >
                                      Disabled
                                    </Label>
                                  </div>
                                {/if}
                              </div>
                            {/if}
                          </div>
                        </Accordion.Content>
                      </Accordion.Item>
                    </Accordion.Root>
                  {/if}
                </div>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </ScrollArea>
</div>

<style>
  /* Drag and drop visual feedback */
  :global([data-is-dragging="true"]) {
    opacity: 0.8;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
    z-index: 50;
  }

  :global(.dnd-shadow-item) {
    border: 2px dashed hsl(var(--muted-foreground) / 0.3) !important;
    background: hsl(var(--muted) / 0.5) !important;
  }
</style>
