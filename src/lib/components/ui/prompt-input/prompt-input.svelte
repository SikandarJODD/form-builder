<script lang="ts">
  import ArrowUp from "@lucide/svelte/icons/arrow-up";
  import LoaderCircle from "@lucide/svelte/icons/loader-circle";
  import * as InputGroup from "#lib/components/ui/input-group/index.js";

  let {
    value = $bindable(""),
    disabled = false,
    pending = false,
    placeholder = "describe your form…",
    onSend,
  }: {
    value?: string;
    disabled?: boolean;
    pending?: boolean;
    placeholder?: string;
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
      <InputGroup.Button
        type="submit"
        size="icon-sm"
        variant="default"
        class="rounded-full"
        disabled={!canSend}
        aria-label={pending ? "generating form" : "send prompt"}
      >
        {#if pending}
          <LoaderCircle class="motion-safe:animate-spin" />
        {:else}
          <ArrowUp />
        {/if}
      </InputGroup.Button>
    </InputGroup.Addon>
  </InputGroup.Root>
</form>
