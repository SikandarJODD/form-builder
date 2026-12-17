<script lang="ts">
  import { resolve } from "$app/paths";
  import {
    formV2,
    type SchemaType,
    type TabType,
  } from "../state/form-v2.svelte";
  import { globalFormState } from "../state/global-state.svelte";
  import { isExportMode } from "../utils/export-modes";
  import { schemaOptions } from "../utils/schema-options";
  import ArkTypeIcon from "#lib/components/icons/arktype.svelte";
  import EditorIcon from "#lib/components/icons/editor.svelte";
  import ValibotIcon from "#lib/components/icons/valibot.svelte";
  import ZodIcon from "#lib/components/icons/zod.svelte";
  import Button from "#lib/components/ui/button/button.svelte";
  import * as Select from "#lib/components/ui/select/index.ts";
  import * as Tabs from "#lib/components/ui/tabs/index.ts";
  import * as Tooltip from "#lib/components/ui/tooltip/index.ts";
  import SaveFormModal from "../modal/SaveFormModal.svelte";
  import LayoutGrid from "@lucide/svelte/icons/layout-grid";
  import LayoutTemplate from "@lucide/svelte/icons/layout-template";
  import Sparkles from "@lucide/svelte/icons/sparkles";
  import Share2 from "@lucide/svelte/icons/share-2";
  import FileDown from "@lucide/svelte/icons/file-down";
  import { toast } from "svelte-sonner";

  const tabs: { id: TabType; label: string; icon: typeof LayoutGrid }[] = [
    { id: "fields", label: "Fields", icon: LayoutGrid },
    { id: "template", label: "Templates", icon: LayoutTemplate },
    { id: "ai", label: "AI Form Generation", icon: Sparkles },
    // { id: "settings", label: "Settings", icon: Settings },
  ];

  const schemaIcons = {
    arktype: ArkTypeIcon,
    valibot: ValibotIcon,
    zod: ZodIcon,
    zod3: ZodIcon,
  } satisfies Record<SchemaType, typeof ZodIcon>;

  let {
    showCode,
    onToggleCode,
  }: { showCode: boolean; onToggleCode: () => void } = $props();

  let saveModalOpen = $state(false);
  let importModalOpen = $state(false);
  let importLoading = $state(false);
  let ImportFormModal =
    $state.raw<typeof import("../modal/ImportFormModal.svelte").default>();

  // Use global state
  let schemaValue = $derived(globalFormState.schema);
  const selectedSchema = $derived(
    schemaOptions.find((option) => option.value === schemaValue),
  );

  const handleSchemaChange = (value: string) => {
    globalFormState.setSchema(value as SchemaType);
  };

  const handleModeChange = (value: string) => {
    if (isExportMode(value)) globalFormState.setMode(value);
  };

  const handleReset = () => {
    formV2.reset();
  };

  const handleSaveClick = () => {
    saveModalOpen = true;
  };

  const handleImportClick = async () => {
    if (importLoading) return;

    if (!ImportFormModal) {
      importLoading = true;
      try {
        const { default: Modal } =
          await import("../modal/ImportFormModal.svelte");
        ImportFormModal = Modal;
      } catch {
        toast.error("Could not load the import dialog", {
          description: "Reload the page to try again.",
        });
        return;
      } finally {
        importLoading = false;
      }
    }

    importModalOpen = true;
  };

  const handleTabClick = (tab: TabType) => {
    formV2.activeTab = tab;
  };

  // Share form via link
  const handleShare = async () => {
    try {
      const formData = {
        rows: formV2.rows,
        schema: globalFormState.schema,
        mode: globalFormState.mode,
        timestamp: Date.now(),
      };

      // Encode to base64
      const jsonString = JSON.stringify(formData);
      const bytes = new TextEncoder().encode(jsonString);
      const encoded = btoa(
        Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""),
      );

      // Create shareable URL
      const shareUrl = new URL(resolve("/playground"), window.location.href);
      shareUrl.searchParams.set("share", encoded);

      // Copy to clipboard
      await navigator.clipboard.writeText(shareUrl.href);

      toast.success("Link copied!", {
        description:
          "Share link expires in 24 hours. Anyone with this link can view and edit the form.",
      });
    } catch (error) {
      toast.error("Failed to create share link", {
        description:
          error instanceof Error ? error.message : "Please try again",
      });
    }
  };
</script>

<header
  class="flex min-h-14 flex-wrap items-center justify-between gap-y-2 border-b px-4 py-2"
>
  <!-- Left side: Tabs -->
  <div class="flex items-center gap-1">
    {#each tabs as tab (tab.id)}
      <Button
        variant={formV2.activeTab === tab.id && tab.id !== "ai"
          ? "secondary"
          : "ghost"}
        size="sm"
        aria-label={tab.label}
        aria-pressed={formV2.activeTab === tab.id}
        data-s-event={`builder:${tab.id === "ai" ? "ai-form-generation" : tab.id}`}
        onclick={() => handleTabClick(tab.id)}
        class={[
          "gap-2 rounded-full px-3 [&_svg:not([class*='size-'])]:size-3.5",
          tab.id === "ai" &&
            "relative bg-emerald-50 dark:bg-emerald-800/20 text-emerald-600 dark:text-emerald-400/90 dark:hover:bg-emerald-800/30 hover:bg-emerald-50/80 hover:text-emerald-500 dark:hover:text-emerald-400/80",
        ]}
      >
        <tab.icon class="h-4 w-4" strokeWidth={1.6} />
        <span class="hidden sm:inline">{tab.label}</span>
        {#if tab.id === "ai"}
          <span
            aria-hidden="true"
            class="absolute -inset-e-0.5 top-0 size-2 rounded-full bg-emerald-500 outline-2 outline-background"
          ></span>
        {/if}
      </Button>
    {/each}
  </div>
  <!-- Center Side: Main Code -->
  <div
    class="order-last flex w-full flex-wrap items-center justify-center gap-2 lg:order-none lg:w-auto"
  >
    <!-- Code and Editor switch -->
    <Button
      variant="secondary"
      size="sm"
      onclick={onToggleCode}
      aria-label={showCode ? "Editor" : "Code"}
      class="gap-1.5 rounded-full px-3"
    >
      {#if showCode}
        <EditorIcon aria-hidden="true" />
      {:else}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="128"
          height="128"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          color="currentColor"
        >
          <path
            opacity="0.4"
            d="M18 16L19.8398 17.5858C20.6133 18.2525 21 18.5858 21 19C21 19.4142 20.6133 19.7475 19.8398 20.4142L18 22"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></path>
          <path
            opacity="0.4"
            d="M14 16L12.1602 17.5858C11.3867 18.2525 11 18.5858 11 19C11 19.4142 11.3867 19.7475 12.1602 20.4142L14 22"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></path>
          <path
            d="M20 13.0032L20 7.8199C20 6.12616 20 5.27929 19.732 4.60291C19.3013 3.51555 18.3902 2.65784 17.2352 2.25228C16.5168 2 15.6173 2 13.8182 2C10.6698 2 9.09563 2 7.83836 2.44148C5.81714 3.15122 4.22281 4.6522 3.46894 6.55509C3 7.73875 3 9.22077 3 12.1848L3 14.731C3 17.8013 3 19.3364 3.8477 20.4025C4.09058 20.708 4.37862 20.9792 4.70307 21.2078C5.61506 21.8506 6.85019 21.9757 9 22"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></path>
          <path
            d="M3 12C3 10.159 4.49238 8.66667 6.33333 8.66667C6.99912 8.66667 7.78404 8.78333 8.43137 8.60988C9.00652 8.45576 9.45576 8.00652 9.60988 7.43136C9.78333 6.78404 9.66667 5.99912 9.66667 5.33333C9.66667 3.49238 11.1591 2 13 2"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          ></path>
        </svg>
      {/if}
      <span class="hidden sm:inline">{showCode ? "Editor" : "Code"}</span>
    </Button>

    <!-- Schema Selector -->
    <Select.Root
      type="single"
      value={schemaValue}
      onValueChange={handleSchemaChange}
    >
      <Select.Trigger
        aria-label="Schema library"
        size="sm"
        class="w-36 rounded-full cursor-pointer"
      >
        <span data-slot="select-value">
          {#if selectedSchema}
            {@const Icon = schemaIcons[selectedSchema.value]}
            <Icon aria-hidden="true" />
            {selectedSchema.label}
          {:else}
            Schema
          {/if}
        </span>
      </Select.Trigger>
      <Select.Content>
        {#each schemaOptions as schema (schema.value)}
          {@const Icon = schemaIcons[schema.value]}
          <Select.Item
            value={schema.value}
            label={schema.label}
            data-s-event={`schema:${schema.value === "zod" ? "zod4" : schema.value}`}
            class="cursor-pointer text-[13px]"
          >
            <Icon aria-hidden="true" />
            {schema.label}
          </Select.Item>
        {/each}
      </Select.Content>
    </Select.Root>

    <Tabs.Root value={globalFormState.mode} onValueChange={handleModeChange}>
      <Tabs.List
        aria-label="Export mode"
        class="flex-wrap rounded-full group-data-horizontal/tabs:h-auto"
      >
        <Tabs.Trigger
          value="shadcn-remote"
          data-s-event="format:shadcn-remote"
          class="rounded-full text-xs cursor-pointer"
        >
          Shadcn + Remote Functions
        </Tabs.Trigger>
        <Tabs.Trigger
          value="superforms"
          data-s-event="format:superforms"
          class="rounded-full text-xs cursor-pointer"
        >
          Shadcn + Superforms
        </Tabs.Trigger>
        <Tabs.Trigger
          value="remote"
          data-s-event="format:remote"
          class="rounded-full text-xs cursor-pointer"
        >
          Plain SvelteKit
        </Tabs.Trigger>
        <Tabs.Trigger
          value="shadcn-spa"
          data-s-event="format:shadcn-spa"
          class="rounded-full text-xs cursor-pointer"
        >
          Shadcn + SPA
        </Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>
  </div>

  <!-- Right side: Controls -->
  <div class="flex items-center gap-1">
    <!-- Save Button -->
    <Button
      variant="secondary"
      size="sm"
      onclick={handleSaveClick}
      class="gap-1.5 [&_svg:not([class*='size-'])]:size-3.5"
    >
      <!-- <Save class="h-4 w-4" /> -->
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="128"
        height="128"
        viewBox="0 0 24 24"
        fill="none"
        role="img"
        color="currentColor"
      >
        <path
          opacity="0.1"
          d="M4 17.9808V9.70753C4 6.07416 4 4.25748 5.17157 3.12874C6.34315 2 8.22876 2 12 2C15.7712 2 17.6569 2 18.8284 3.12874C20 4.25748 20 6.07416 20 9.70753V17.9808C20 20.2867 20 21.4396 19.2272 21.8523C17.7305 22.6514 14.9232 19.9852 13.59 19.1824C12.8168 18.7168 12.4302 18.484 12 18.484C11.5698 18.484 11.1832 18.7168 10.41 19.1824C9.0768 19.9852 6.26947 22.6514 4.77285 21.8523C4 21.4396 4 20.2867 4 17.9808Z"
          fill="currentColor"
        ></path>
        <path
          d="M4 17.9808V9.70753C4 6.07416 4 4.25748 5.17157 3.12874C6.34315 2 8.22876 2 12 2C15.7712 2 17.6569 2 18.8284 3.12874C20 4.25748 20 6.07416 20 9.70753V17.9808C20 20.2867 20 21.4396 19.2272 21.8523C17.7305 22.6514 14.9232 19.9852 13.59 19.1824C12.8168 18.7168 12.4302 18.484 12 18.484C11.5698 18.484 11.1832 18.7168 10.41 19.1824C9.0768 19.9852 6.26947 22.6514 4.77285 21.8523C4 21.4396 4 20.2867 4 17.9808Z"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        ></path>
      </svg>
      <span class="hidden sm:inline">Save</span>
    </Button>

    <!-- Share Button -->
    <Tooltip.Provider>
      <Tooltip.Root delayDuration={100}>
        <Tooltip.Trigger>
          <Button
            variant="secondary"
            size="sm"
            onclick={handleShare}
            class="gap-1.5 [&_svg:not([class*='size-'])]:size-3.5"
          >
            <Share2 class="h-4 w-4" strokeWidth={1.6} />
            <span class="hidden sm:inline">Share</span>
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content>
          <p>Share form via link (expires in 24h)</p>
        </Tooltip.Content>
      </Tooltip.Root>
    </Tooltip.Provider>

    <!-- Import Button -->
    <Tooltip.Provider>
      <Tooltip.Root delayDuration={100}>
        <Tooltip.Trigger>
          <Button
            variant="secondary"
            size="sm"
            onclick={handleImportClick}
            aria-label="Import form"
            aria-busy={importLoading}
            class="gap-1.5 rounded-full [&_svg:not([class*='size-'])]:size-3.5"
          >
            <FileDown class="h-4 w-4" strokeWidth={1.6} />
            <span class="hidden sm:inline">
              {importLoading ? "Loading…" : "Import"}
            </span>
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content>
          <p>Import form from JSON</p>
        </Tooltip.Content>
      </Tooltip.Root>
    </Tooltip.Provider>

    <!-- Reset Button -->
    <Tooltip.Provider>
      <Tooltip.Root delayDuration={100}>
        <Tooltip.Trigger>
          <Button
            variant="secondary"
            size="sm"
            onclick={handleReset}
            class="gap-1.5 [&_svg:not([class*='size-'])]:size-3.5"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="128"
              height="128"
              viewBox="0 0 24 24"
              fill="none"
              role="img"
              color="currentColor"
            >
              <path
                opacity="0.4"
                d="M20.4879 15C19.2524 18.4956 15.9187 21 12 21C7.02943 21 3 16.9706 3 12C3 7.02943 7.02943 3 12 3C15.7292 3 18.9286 5.26806 20.2941 8.5"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></path>
              <path
                d="M15 9H18C19.4142 9 20.1213 9 20.5607 8.56066C21 8.12132 21 7.41421 21 6V3"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></path>
            </svg>
            Reset
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content>
          <p>Reset Form</p>
        </Tooltip.Content>
      </Tooltip.Root>
    </Tooltip.Provider>
  </div>
</header>

<!-- Save Form Modal -->
<SaveFormModal
  bind:open={saveModalOpen}
  onOpenChange={(v) => (saveModalOpen = v)}
/>

<!-- Import Form Modal -->
{#if ImportFormModal}
  <ImportFormModal
    bind:open={importModalOpen}
    onOpenChange={(v) => (importModalOpen = v)}
  />
{/if}
