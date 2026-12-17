<script lang="ts">
  import DocsLayout from "#lib/components/sidebar/docs-layout.svelte";

  let { children } = $props();
</script>

<DocsLayout>{@render children()}</DocsLayout>
