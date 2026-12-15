<script lang="ts">
  import Heading from "#lib/components/v2/docs/Heading.svelte";
  import Subheading from "#lib/components/v2/docs/Subheading.svelte";
</script>

<svelte:head>
  <title>Installation - Form Builder</title>
  <meta name="description" content="Set up a generated form in a SvelteKit project." />
</svelte:head>

<div class="mx-auto max-w-4xl px-6 py-8 pb-16">
  <Heading>Installation</Heading>
  <Subheading>Set up a generated form in your SvelteKit project.</Subheading>

  <p class="mt-8 text-muted-foreground">
    Open the <a href="/playground" class="text-primary hover:underline">playground</a>,
    choose an export and a validator, then open the <strong>Install</strong> tab.
    Its commands match the fields and package manager you selected.
  </p>

  <section class="mt-10 space-y-3 text-muted-foreground">
    <h2 class="text-xl font-semibold text-foreground">Remote Functions</h2>
    <p>
      Shadcn + Remote Functions is the default. Both remote exports use the selected validator.
      The shadcn export also includes commands to install the components used by your form.
    </p>
    <p>
      In SvelteKit 3,
      enable remote functions and experimental async in the SvelteKit plugin options in
      <code>vite.config.ts</code>. The Install tab shows the settings to add.
    </p>
    <p>
      Copy <code>+page.svelte</code>, <code>form.remote.ts</code>, and
      <code>schema.ts</code> into the same route directory.
    </p>
  </section>

  <section class="mt-10 space-y-3 text-muted-foreground">
    <h2 class="text-xl font-semibold text-foreground">shadcn-svelte + Superforms</h2>
    <p>
      Install Superforms and your validator, then use the generated commands to
      add the shadcn-svelte components and any field-specific dependencies.
    </p>
    <p>
      Copy <code>+page.svelte</code>, <code>+page.server.ts</code>, and
      <code>schema.ts</code> into the same route directory.
    </p>
  </section>
</div>
