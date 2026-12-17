<script lang="ts">
  import * as Markdown from "#lib/components/markdown/index.js";

  const extras = [
    { name: "Phone input", url: "https://shadcn-svelte-extras.com/docs/components/phone-input" },
    { name: "Tags input", url: "https://shadcn-svelte-extras.com/docs/components/tags-input" },
    { name: "File drop zone", url: "https://shadcn-svelte-extras.com/docs/components/file-drop-zone" },
  ];
</script>

<svelte:head>
  <title>Introduction · Form Builder</title>
  <meta name="description" content="Find the components used in your exported forms." />
</svelte:head>

<article>
  <Markdown.H1>Introduction</Markdown.H1>
  <Markdown.Paragraph class="mt-3">Build a form in the playground, then copy the code into your SvelteKit project.</Markdown.Paragraph>

  <section aria-labelledby="features" class="mt-10">
    <Markdown.H2 id="features" class="text-xl">Features</Markdown.H2>
    <Markdown.UnorderedList class="mt-4 text-sm">
      <Markdown.ListItem>AI form generation from a prompt, using your OpenRouter key.</Markdown.ListItem>
      <Markdown.ListItem>Visual editing with drag-and-drop fields and a live preview.</Markdown.ListItem>
      <Markdown.ListItem>Ready-made templates to start from.</Markdown.ListItem>
      <Markdown.ListItem>Validation with Zod, Valibot or ArkType.</Markdown.ListItem>
      <Markdown.ListItem>Code exports for Superforms or SvelteKit remote functions.</Markdown.ListItem>
      <Markdown.ListItem>Save forms in your browser and share them by link.</Markdown.ListItem>
    </Markdown.UnorderedList>
  </section>

  <section aria-labelledby="components" class="mt-10">
    <Markdown.H2 id="components" class="text-xl">Components</Markdown.H2>
    <Markdown.Paragraph>Most fields use shadcn-svelte. The components below come from shadcn-svelte-extras.</Markdown.Paragraph>

    <Markdown.Table class="text-sm" aria-label="Additional field components">
      <Markdown.Thead>
        <Markdown.Tr>
          <Markdown.Th scope="col">Component</Markdown.Th>
          <Markdown.Th scope="col">shadcn-svelte-extras component</Markdown.Th>
        </Markdown.Tr>
      </Markdown.Thead>
      <Markdown.Tbody>
        {#each extras as component (component.url)}
          <Markdown.Tr>
            <Markdown.Td>{component.name}</Markdown.Td>
            <Markdown.Td>
              <Markdown.Link href={component.url} aria-label={`${component.name} docs on shadcn-svelte-extras`}>
                View docs
              </Markdown.Link>
            </Markdown.Td>
          </Markdown.Tr>
        {/each}
      </Markdown.Tbody>
    </Markdown.Table>

    <Markdown.Paragraph>For our own components, see <Markdown.Link href="/components/location-input">Location input</Markdown.Link> and <Markdown.Link href="/components/password-input">Password input</Markdown.Link>.</Markdown.Paragraph>
  </section>

  <section aria-labelledby="author" class="mt-10">
    <Markdown.H2 id="author" class="text-xl">Built by Bhide Svelte</Markdown.H2>
    <Markdown.Paragraph>I build tools for Svelte developers. Find more of my work at <Markdown.Link href="https://bhide.dev">bhide.dev</Markdown.Link>.</Markdown.Paragraph>
  </section>

  <section aria-labelledby="support" class="mt-10">
    <Markdown.H2 id="support" class="text-xl">Support my work</Markdown.H2>
    <Markdown.Paragraph>If this helps you, <Markdown.Link href="https://github.com/SikandarJODD/form-builder">star the project on GitHub</Markdown.Link> or <Markdown.Link href="https://github.com/sponsors/SikandarJODD">sponsor my work</Markdown.Link>.</Markdown.Paragraph>
  </section>
</article>
