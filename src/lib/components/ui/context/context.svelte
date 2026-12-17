<script lang="ts">
  import * as Popover from "#lib/components/ui/popover/index.js";
  import { Button, type ButtonVariant } from "#lib/components/ui/button/index.js";
  import { Progress } from "#lib/components/ui/progress/index.js";
  import type { ComponentProps } from "svelte";
  import ContextIcon from "./context-icon.svelte";

  let {
    usage,
    limit = 0,
    variant = "outline",
    class: className,
    side = "bottom",
  }: {
    usage?: { input: number; output: number; reasoning?: number };
    limit?: number;
    variant?: ButtonVariant;
    class?: string;
    side?: ComponentProps<typeof Popover.Content>["side"];
  } = $props();

  const used = $derived(usage && usage.input + usage.output + (usage.reasoning ?? 0));
  const hasLimit = $derived(Number.isFinite(limit) && limit > 0);
  const percent = $derived(used !== undefined && hasLimit ? Math.max(0, (used / limit) * 100) : undefined);
  const rows = $derived([
    { label: "Input", value: usage?.input },
    { label: "Output", value: usage?.output },
    { label: "Reasoning", value: usage?.reasoning },
  ]);

  function formatTokens(value: number) {
    if (value < 1000) {
      return String(value);
    }

    return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  }
</script>

<Popover.Root>
  <Popover.Trigger>
    {#snippet child({ props })}
      <Button
        {...props}
        {variant}
        size="icon-sm"
        class={className}
        aria-label={percent === undefined ? "Model context usage" : `Model context usage, ${Math.round(percent)}%`}
        title="Model context usage"
      >
        <ContextIcon value={percent ?? 0} />
      </Button>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content {side} class="flex w-64 flex-col gap-3" aria-label="Model context usage">
    <div class="flex items-center justify-between gap-3 text-sm">
      <span class="font-medium">Context</span>
      <span class="text-muted-foreground">
        {used === undefined ? "—" : formatTokens(used)} / {hasLimit ? formatTokens(limit) : "—"}
      </span>
    </div>
    {#if percent !== undefined}
      <Progress value={Math.min(100, percent)} aria-label="Context used" />
    {/if}
    {#if usage}
      <div class="flex flex-col gap-1 text-sm">
        {#each rows as row (row.label)}
          {#if row.value !== undefined}
            <div class="flex justify-between gap-3">
              <span class="text-muted-foreground">{row.label}</span>
              <span>{formatTokens(row.value)}</span>
            </div>
          {/if}
        {/each}
      </div>
    {:else}
      <p class="text-xs text-muted-foreground">Token usage appears after generation.</p>
    {/if}
  </Popover.Content>
</Popover.Root>
