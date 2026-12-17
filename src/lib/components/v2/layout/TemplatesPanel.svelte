<script lang="ts">
  import { formV2 } from "../state/form-v2.svelte";
  import { templates } from "../utils/templates";
  import { ScrollArea } from "#lib/components/ui/scroll-area/index.ts";
  import { savedFormsV2 } from "../state/form-v2.svelte";
  import LayoutList from "@lucide/svelte/icons/layout-list";
  import SavedFormItem from "../ui/SavedFormItem.svelte";
  import { fly, fade, scale } from "svelte/transition";
  import { flip } from "svelte/animate";

  const handleTemplateClick = (templateIndex: number) => {
    const template = templates[templateIndex];
    formV2.loadTemplate(template.rows);

    // Stay on templates tab so user can see all templates
  };
</script>

<div class="flex h-full flex-col bg-background">
  <!-- Header -->
  <div class="border-b px-4 py-3">
    <h3 class="font-semibold text-sm">Templates</h3>
    <p class="text-xs text-muted-foreground">Saved forms & templates</p>
  </div>

  <ScrollArea class="min-h-0 flex-1 p-3" scrollbarYClasses="hidden">
    <!-- Saved Forms Section -->
    {#if savedFormsV2.current.length > 0}
      <fieldset
        class="mb-4 min-w-0 rounded-lg border bg-muted/35 p-2"
        in:fade={{ duration: 200 }}
      >
        <legend class="ml-1 px-1.5 text-xs font-medium text-muted-foreground">
          Saved forms
        </legend>
        {#each savedFormsV2.current as form (form.id)}
          <div
            animate:flip={{ duration: 300 }}
            in:fly={{ y: -20, duration: 300, delay: 50 }}
            out:scale={{ duration: 200, start: 0.95 }}
          >
            <SavedFormItem {form} />
          </div>
        {/each}
      </fieldset>
    {/if}

    <!-- Templates Section -->
    <fieldset class="min-w-0 rounded-lg border bg-muted/35 p-2">
      <legend class="ml-1 px-1.5 text-xs font-medium text-muted-foreground">
        Templates
      </legend>
      {#each templates as template, index (template.name)}
        <button
          onclick={() => handleTemplateClick(index)}
          in:fade={{ duration: 200, delay: Math.min(index * 30, 300) }}
          class="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-accent focus-visible:bg-accent"
        >
          <!-- Template Icon -->
          <div class="shrink-0 rounded-md border bg-background p-1.5">
            <LayoutList class="size-4 text-muted-foreground" strokeWidth={1.6} />
          </div>

          <!-- Template Info -->
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium truncate">{template.name}</p>
            <p class="text-xs text-muted-foreground mt-0.5">
              <span class="font-mono">
                {template.rows.reduce((count, row) => count + row.fields.length, 0)}
              </span>
              fields
            </p>
          </div>
        </button>
      {/each}
    </fieldset>
  </ScrollArea>
</div>
