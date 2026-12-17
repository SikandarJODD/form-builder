<script lang="ts">
  let { value, class: className }: { value: number; class?: string } = $props();

  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const percent = $derived(Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0);
  const dashOffset = $derived(circumference * (1 - percent / 100));
</script>

<svg
  aria-hidden="true"
  class={className}
  width="20"
  height="20"
  viewBox="0 0 20 20"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
>
  <circle cx="10" cy="10" r={radius} opacity="0.25" />
  {#if percent > 0}
    <circle
      cx="10"
      cy="10"
      r={radius}
      opacity="0.7"
      stroke-dasharray={circumference}
      stroke-dashoffset={dashOffset}
      stroke-linecap="round"
      transform="rotate(-90 10 10)"
    />
  {/if}
</svg>
