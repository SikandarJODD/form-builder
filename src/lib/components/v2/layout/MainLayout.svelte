<script lang="ts">
  import { afterNavigate, replaceState } from "$app/navigation";
  import { page } from "$app/state";
  import * as Resizable from "#lib/components/ui/resizable/index.ts";
  import { formV2 } from "../state/form-v2.svelte";
  import { globalFormState } from "../state/global-state.svelte";
  import { schemaOptions } from "../utils/schema-options";
  import { onMount } from "svelte";
  import { toast } from "svelte-sonner";
  import Header from "./Header.svelte";
  import FieldsPanel from "./FieldsPanel.svelte";
  import TemplatesPanel from "./TemplatesPanel.svelte";
  import EditorPanel from "./EditorPanel.svelte";
  import PreviewPanel from "./PreviewPanel.svelte";
  import CodeModal from "../modal/CodeModal.svelte";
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
      if (formData.mode === "remote" || formData.mode === "superforms") {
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

      // Ctrl+M or Cmd+M: Open code modal
      if ((e.ctrlKey || e.metaKey) && e.key === "m") {
        e.preventDefault();
        triggerCodeModal();
        return;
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

  // State for modals (to be controlled by shortcuts)
  let saveModalOpen = $state(false);
  let codeModalOpen = $state(false);

  // Trigger functions for keyboard shortcuts
  function triggerSave() {
    saveModalOpen = true;
  }

  function triggerCodeModal() {
    codeModalOpen = true;
  }
</script>

<div class="flex min-h-[calc(100vh-4rem)] flex-col bg-background">
  <!-- Header -->
  <Header />

  <!-- Main Content: 3-Panel Resizable Layout -->
  <Resizable.PaneGroup direction="horizontal" class="flex-1">
    <!-- Left Panel - Conditionally render FieldsPanel or TemplatesPanel -->
    <Resizable.Pane defaultSize={23} minSize={15} maxSize={25}>
      {#if formV2.activeTab === "template"}
        <TemplatesPanel />
      {:else if formV2.activeTab === "settings"}
        <div class="flex h-full items-center justify-center p-4">
          <p class="text-sm text-muted-foreground">
            Settings Panel (Coming Soon)
          </p>
        </div>
      {:else}
        <FieldsPanel />
      {/if}
    </Resizable.Pane>

    <Resizable.Handle withHandle />

    <!-- Editor Panel (Middle) - Always shows current form state -->
    <Resizable.Pane defaultSize={40} minSize={30} maxSize={50}>
      <EditorPanel />
    </Resizable.Pane>

    <Resizable.Handle withHandle />

    <!-- Preview Panel (Right) - Always shows live preview -->
    <Resizable.Pane defaultSize={35} minSize={25} maxSize={55}>
      <PreviewPanel />
    </Resizable.Pane>
  </Resizable.PaneGroup>
</div>

<!-- Code Modal (triggered by keyboard shortcut) -->
<CodeModal
  bind:open={codeModalOpen}
  onOpenChange={(v) => (codeModalOpen = v)}
/>

<!-- Save Form Modal (triggered by keyboard shortcut) -->
<SaveFormModal
  bind:open={saveModalOpen}
  onOpenChange={(v) => (saveModalOpen = v)}
/>
