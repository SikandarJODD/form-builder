<script lang="ts">
  import { page } from "$app/state";
  import ComponentDocs from "#lib/components/main/component-docs.svelte";
  import { LocationSelector } from "#lib/components/main/location-selector/index.js";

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
</script>

<ComponentDocs
  title="Location input"
  description="Search for a country, then choose a state where available."
  installationUrl={`${page.url.origin}/r/location-input.json`}
  {usage}
>
  <LocationSelector />
</ComponentDocs>
