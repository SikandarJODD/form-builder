<script lang="ts">
  import { page } from "$app/state";
  import { PasswordInput } from "#lib/components/main/password-input/index.js";
  import * as Markdown from "#lib/components/markdown/index.js";
  import CodeFrame from "#lib/components/ui/code/code-frame.svelte";
  import { PMCommand } from "#lib/components/ui/pm-command/index.js";

  const title = "Password input";
  const description = "A password field with a button to show or hide its value.";

  let value = $state("");
  const usage = `<script lang="ts">
  import { PasswordInput } from "#lib/components/main/password-input/index.js";

  let password = $state("");
</` + `script>

<PasswordInput bind:value={password} placeholder="Enter your password" />`;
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
      <PasswordInput id="password-preview" bind:value placeholder="Enter your password" />
    </div>
  </section>

  <section aria-labelledby="installation" class="mt-10 space-y-4">
    <Markdown.H2 id="installation" class="text-xl">Installation</Markdown.H2>
    <Markdown.Paragraph class="text-sm">Run this in a project set up with shadcn-svelte.</Markdown.Paragraph>
    <PMCommand command="execute" args={["shadcn-svelte@latest", "add", `${page.url.origin}/r/password-input.json`]} />
  </section>

  <section aria-labelledby="usage" class="mt-10 space-y-4">
    <Markdown.H2 id="usage" class="text-xl">Usage</Markdown.H2>
    <CodeFrame code={{ filename: "usage-code.svelte", filecode: usage, lang: "svelte" }} />
  </section>
</article>
