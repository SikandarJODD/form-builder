<script lang="ts">
  import type { Snippet } from "svelte";
  import * as Markdown from "#lib/components/markdown/index.js";
  import { PMCommand } from "#lib/components/ui/pm-command/index.js";
  import * as CodeBlock from "#lib/components/ui/code-block/index.js";
  import { useHighlightedCode } from "#lib/hooks/use-highlighted-code.svelte.ts";

  let { title, description, installationUrl, usage, children }: {
    title: string;
    description: string;
    installationUrl: string;
    usage: string;
    children: Snippet;
  } = $props();

  const lines = useHighlightedCode(() => usage, () => "svelte");
</script>

<svelte:head>
  <title>{title} · Form Builder</title>
  <meta name="description" content={description} />
</svelte:head>

<article class="min-w-0">
  <Markdown.H1>{title}</Markdown.H1>
  <Markdown.Paragraph class="mt-3">{description}</Markdown.Paragraph>

  <section aria-label="Preview" class="mt-8 flex min-h-56 items-center justify-center rounded-lg border p-5 sm:p-10">
    <div class="w-full max-w-sm">
      {@render children()}
    </div>
  </section>

  <section aria-labelledby="installation" class="mt-10 space-y-4">
    <Markdown.H2 id="installation" class="text-xl">Installation</Markdown.H2>
    <Markdown.Paragraph class="text-sm">Run this in a project set up with shadcn-svelte.</Markdown.Paragraph>
    <PMCommand command="execute" args={["shadcn-svelte@latest", "add", installationUrl]} />
  </section>

  <section aria-labelledby="usage" class="mt-10 space-y-4">
    <Markdown.H2 id="usage" class="text-xl">Usage</Markdown.H2>
    <CodeBlock.Root>
      <CodeBlock.Header class="justify-between border-b px-4 py-2.5">
        <CodeBlock.Title class="font-mono text-xs font-normal">usage-code.svelte</CodeBlock.Title>
        <CodeBlock.CopyButton value={usage} size="icon-sm" />
      </CodeBlock.Header>
      <CodeBlock.Content aria-label="Usage example">
        {#each lines.current as line, index (index)}
          <CodeBlock.Line code={line} />
        {/each}
      </CodeBlock.Content>
    </CodeBlock.Root>
  </section>
</article>
