<script lang="ts">
  import ArrowUp from "@lucide/svelte/icons/arrow-up";
  import { CoolSpinner } from "#lib/components/ui/cool-spinner/index.js";
  import * as InputGroup from "#lib/components/ui/input-group/index.js";
  import type { Snippet } from "svelte";

  let {
    value = $bindable(""),
    disabled = false,
    pending = false,
    placeholder = "describe your form…",
    actions,
    onSend,
  }: {
    value?: string;
    disabled?: boolean;
    pending?: boolean;
    placeholder?: string;
    actions?: Snippet;
    onSend: (prompt: string) => void;
  } = $props();

  const canSend = $derived(!disabled && !pending && value.trim().length > 0);
</script>

<form
  onsubmit={(event) => {
    event.preventDefault();
    if (canSend) onSend(value.trim());
  }}
>
  <InputGroup.Root class="rounded-xl">
    <InputGroup.Textarea
      bind:value
      {placeholder}
      disabled={disabled || pending}
      aria-label="form prompt"
      maxlength={2000}
      rows={2}
      class="max-h-28 p-2.5 text-base pointer-fine:text-sm"
      onkeydown={(event) => {
        if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
          event.preventDefault();
          event.currentTarget.form?.requestSubmit();
        }
      }}
    />
    <InputGroup.Addon align="block-end" class="justify-end">
      {#if actions}
        <div class="mr-auto min-w-0">
          {@render actions()}
        </div>
      {/if}
      <InputGroup.Button
        type="submit"
        size="icon-sm"
        variant="default"
        class="shrink-0 rounded-full"
        disabled={!canSend}
        aria-label={pending ? "generating form" : "send prompt"}
      >
        {#if pending}
          <CoolSpinner />
        {:else}
          <ArrowUp />
        {/if}
      </InputGroup.Button>
    </InputGroup.Addon>
  </InputGroup.Root>
</form>
