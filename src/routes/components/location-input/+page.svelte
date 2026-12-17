<script lang="ts">
  import { asset, resolve } from "$app/paths";
  import { page } from "$app/state";
  import Download from "@lucide/svelte/icons/download";
  import { LocationSelector } from "#lib/components/main/location-selector/index.js";
  import * as Markdown from "#lib/components/markdown/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import CodeFrame from "#lib/components/ui/code/code-frame.svelte";
  import * as Item from "#lib/components/ui/item/index.js";
  import { PMCommand } from "#lib/components/ui/pm-command/index.js";

  const title = "Location input";
  const description = "Search for a country, then choose a state where available.";
  const downloads = [
    {
      filename: "countries.json",
      href: resolve("/components/location-input/downloads/countries.json"),
      description: "The full country list.",
    },
    {
      filename: "states.zip",
      href: asset("components/location-input/downloads/states.zip"),
      description: "The states/ folder with one JSON file per supported country.",
    },
  ];

  const usage = `<script lang="ts">
  import {
    LocationSelector,
    type CountryProps,
    type StateProps,
  } from "#lib/components/main/location-selector/index.js";

  let country = $state<CountryProps | null>(null);
  let state = $state<StateProps | null>(null);
</` + `script>

<LocationSelector
  bind:selectedCountry={country}
  bind:selectedState={state}
/>`;

  const defaultCountry = `<script lang="ts">
  import { LocationSelector, type CountryProps } from "#lib/components/main/location-selector/index.js";
  import countryData from "#lib/data/countries.json";

  const countries = countryData as CountryProps[];
  let country = $state<CountryProps | null>(
    countries.find((country) => country.iso2 === "IN") ?? null
  );
</` + `script>

<LocationSelector bind:selectedCountry={country} />`;

  const disableEditing = `<script lang="ts">
  import { LocationSelector } from "#lib/components/main/location-selector/index.js";

  let disabled = $state(false);
</` + `script>

<label>
  <input type="checkbox" bind:checked={disabled} />
  Lock location
</label>

<LocationSelector {disabled} />`;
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
      <LocationSelector />
    </div>
  </section>

  <section aria-labelledby="installation" class="mt-10 space-y-4">
    <Markdown.H2 id="installation" class="text-xl">Installation</Markdown.H2>
    <Markdown.Paragraph class="text-sm">
      Run this in your shadcn-svelte project to install the component and its data files.
    </Markdown.Paragraph>
    <PMCommand command="execute" args={["shadcn-svelte@latest", "add", `${page.url.origin}/r/location-input.json`]} />
  </section>

  <section aria-labelledby="downloads" class="mt-10 space-y-4">
    <Markdown.H2 id="downloads" class="text-xl">Data downloads</Markdown.H2>
    <Item.Group>
      {#each downloads as { filename, href, description: fileDescription } (filename)}
        <Item.Root variant="outline" role="listitem">
          <Item.Content>
            <Item.Title>{filename}</Item.Title>
            <Item.Description>{fileDescription}</Item.Description>
          </Item.Content>
          <Item.Actions>
            <Button {href} download={filename} aria-label={`Download ${filename}`} variant="outline" size="sm">
              <Download stroke-width={1.5} aria-hidden="true" />
              Download
            </Button>
          </Item.Actions>
        </Item.Root>
      {/each}
    </Item.Group>
    <Markdown.H3>Set up the data manually</Markdown.H3>
    <Markdown.OrderedList class="mt-0">
      <Markdown.ListItem>
        Download <Markdown.CodeSpan>countries.json</Markdown.CodeSpan> and save it in
        <Markdown.CodeSpan>src/lib/data/</Markdown.CodeSpan>.
      </Markdown.ListItem>
      <Markdown.ListItem>
        Extract <Markdown.CodeSpan>states.zip</Markdown.CodeSpan> into
        <Markdown.CodeSpan>src/lib/data/</Markdown.CodeSpan>. The ZIP contains the
        <Markdown.CodeSpan>states/</Markdown.CodeSpan> folder.
      </Markdown.ListItem>
    </Markdown.OrderedList>
  </section>

  <section aria-labelledby="usage" class="mt-10 space-y-4">
    <Markdown.H2 id="usage" class="text-xl">Usage</Markdown.H2>
    <CodeFrame code={{ filename: "usage-code.svelte", filecode: usage, lang: "svelte" }} />

    <Markdown.H3>Preselect a country</Markdown.H3>
    <CodeFrame code={{ filename: "default-country.svelte", filecode: defaultCountry, lang: "svelte" }} />

    <Markdown.H3>Lock the selection</Markdown.H3>
    <CodeFrame code={{ filename: "lock-location.svelte", filecode: disableEditing, lang: "svelte" }} />
  </section>
</article>
