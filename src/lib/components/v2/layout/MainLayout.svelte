<script lang="ts">
  import { afterNavigate, replaceState } from "$app/navigation";
  import { page } from "$app/state";
  import * as Resizable from "#lib/components/ui/resizable/index.ts";
  import { formV2 } from "../state/form-v2.svelte";
  import { globalFormState } from "../state/global-state.svelte";
  import { isExportMode } from "../utils/export-modes";
  import { schemaOptions } from "../utils/schema-options";
  import { watch } from "runed";
  import { onMount } from "svelte";
  import { toast } from "svelte-sonner";
  import Header from "./Header.svelte";
  import FieldsPanel from "./FieldsPanel.svelte";
  import EditorPanel from "./EditorPanel.svelte";
  import PreviewPanel from "./PreviewPanel.svelte";
  import SaveFormModal from "../modal/SaveFormModal.svelte";

  // Handle shared forms from URL
  afterNavigate(() => {
    const url = new URL(page.url.href);
    const shareData = url.searchParams.get("share");
    if (shareData === null) return;

    try {
      // Older links used raw Base64, so URLSearchParams reads '+' as a space.
      const bytes = Uint8Array.from(
        atob(shareData.replaceAll(" ", "+")),
        (char) => char.charCodeAt(0),
      );
      const formData = JSON.parse(new TextDecoder().decode(bytes));
      if (
        !Number.isFinite(formData.timestamp) ||
        !Array.isArray(formData.rows)
      ) {
        throw new Error("Invalid shared form");
      }
      if (Date.now() - formData.timestamp > 24 * 60 * 60 * 1000) {
        toast.error("Share link expired", {
          description:
            "This link is older than 24 hours and is no longer valid.",
        });
        return;
      }

      formV2.reset();
      formV2.rows = formData.rows;
      const schema = schemaOptions.find(
        (option) => option.value === formData.schema,
      );
      if (schema) {
        globalFormState.setSchema(schema.value);
      }
      if (isExportMode(formData.mode)) {
        globalFormState.setMode(formData.mode);
      }
      toast.success("Form loaded from shared link", {
        description: "You can now edit and save this form.",
      });
    } catch {
      toast.error("Invalid share link", {
        description: "The link appears to be corrupted or invalid.",
      });
    } finally {
      url.searchParams.delete("share");
      replaceState(url, page.state);
    }
  });

  // Watch for unsaved changes and warn before unload
  onMount(() => {
    // Keyboard shortcuts
    const handleKeyboardShortcuts = (e: KeyboardEvent) => {
      // Ctrl+S or Cmd+S: Save form
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        triggerSave();
        return;
      }

      // Ctrl+M or Cmd+M: Toggle the Code panel
      if ((e.ctrlKey || e.metaKey) && e.key === "m") {
        e.preventDefault();
        if (!e.repeat) toggleCode();
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (formV2.hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
        return "";
      }
    };

    window.addEventListener("keydown", handleKeyboardShortcuts);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("keydown", handleKeyboardShortcuts);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  });

  let saveModalOpen = $state(false);
  let showCode = $state(false);
  let aiPanel = $state.raw<Promise<typeof import("./ai-panel.svelte")>>();

  watch(
    () => formV2.activeTab,
    (tab) => {
      if (tab === "ai") aiPanel ??= import("./ai-panel.svelte");
    },
  );

  // Trigger functions for keyboard shortcuts
  function triggerSave() {
    saveModalOpen = true;
  }

  function toggleCode() {
    showCode = !showCode;
  }
</script>

{#snippet panelMessage(message: string, role: "status" | "alert")}
  <p {role} class="p-4 text-sm text-muted-foreground">{message}</p>
{/snippet}

<div
  class="flex h-[calc(100dvh-4rem-1px)] flex-col bg-background sm:h-[calc(100dvh-3.5rem-1px)]"
>
  <!-- Header -->
  <Header {showCode} onToggleCode={toggleCode} />

  <!-- Main Content: 3-Panel Resizable Layout -->
  <Resizable.PaneGroup direction="horizontal" class="min-h-0 flex-1">
    <Resizable.Pane defaultSize={23} minSize={15} maxSize={25} class="relative">
      {#if aiPanel}
        <div class="absolute inset-0" hidden={formV2.activeTab !== "ai"}>
          {#await aiPanel}
            {@render panelMessage("Loading AI…", "status")}
          {:then { default: AiPanel }}
            <AiPanel />
          {:catch}
            {@render panelMessage(
              "Could not load AI. Reload the page to try again.",
              "alert",
            )}
          {/await}
        </div>
      {/if}
      {#if formV2.activeTab === "template"}
        {#await import("./TemplatesPanel.svelte")}
          {@render panelMessage("Loading templates…", "status")}
        {:then { default: TemplatesPanel }}
          <TemplatesPanel />
        {:catch}
          {@render panelMessage(
            "Could not load templates. Reload the page to try again.",
            "alert",
          )}
        {/await}
      {:else if formV2.activeTab === "settings"}
        <div class="flex h-full items-center justify-center p-4">
          <p class="text-sm text-muted-foreground">
            Settings Panel (Coming Soon)
          </p>
        </div>
      {:else if formV2.activeTab === "fields"}
        <FieldsPanel />
      {/if}
    </Resizable.Pane>

    <Resizable.Handle withHandle />

    <Resizable.Pane defaultSize={40} minSize={30} maxSize={50} class="relative">
      {#if showCode}
        {#await import("./code-panel.svelte")}
          {@render panelMessage("Loading code preview…", "status")}
        {:then { default: CodePanel }}
          <CodePanel />
        {:catch}
          {@render panelMessage(
            "Could not load the code preview. Reload the page to try again.",
            "alert",
          )}
        {/await}
      {:else}
        <EditorPanel />
      {/if}
    </Resizable.Pane>

    <Resizable.Handle withHandle />

    <!-- Preview Panel (Right) - Always shows live preview -->
    <Resizable.Pane defaultSize={30} minSize={25} maxSize={38}>
      <PreviewPanel />
    </Resizable.Pane>
  </Resizable.PaneGroup>
</div>

<!-- Save Form Modal (triggered by keyboard shortcut) -->
<SaveFormModal
  bind:open={saveModalOpen}
  onOpenChange={(v) => (saveModalOpen = v)}
/>
