<script lang="ts">
  import { cn } from "#lib/utils.ts";

  import Check from "@lucide/svelte/icons/check";
  import ChevronsUpDown from "@lucide/svelte/icons/chevrons-up-down";

  import Button from "#lib/components/ui/button/button.svelte";
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import * as Command from "#lib/components/ui/command/index.ts";
  import {
    ScrollArea,
    Scrollbar,
  } from "#lib/components/ui/scroll-area/index.ts";
  import { watch } from "runed";

  import type { CountryProps, Props, StateProps } from "./types";

  let {
    disabled = false,
    onCountryChange,
    onStateChange,
    selectedCountry = $bindable(null),
    selectedState = $bindable(null),
  }: Props = $props();

  let openCountryDropdown = $state(false);
  let openStateDropdown = $state(false);

  let countriesData = $state.raw<CountryProps[]>();
  let countryLoadFailed = $state(false);
  let countryLoading = $state(false);
  let stateLoadAttempt = $state(0);
  let statesByCountry = $state.raw<{
    countryId: number;
    states: StateProps[] | null;
  }>();

  const countryId = $derived(selectedCountry?.id);
  const availableStates = $derived(
    statesByCountry?.countryId === countryId ? statesByCountry?.states : undefined,
  );

  async function loadCountries() {
    if (countriesData || countryLoading) return;

    countryLoading = true;
    countryLoadFailed = false;
    try {
      const { default: countries } = await import("#lib/data/countries.json");
      countriesData = countries as CountryProps[];
    } catch {
      countryLoadFailed = true;
    } finally {
      countryLoading = false;
    }
  }

  watch([() => countryId, () => stateLoadAttempt], ([id]) => {
    openStateDropdown = false;
    statesByCountry = undefined;
    if (id === undefined) return;

    let current = true;
    void import("./state-data")
      .then(({ loadStates }) => loadStates(id))
      .then(
        (states) => {
          if (current) statesByCountry = { countryId: id, states };
        },
        () => {
          if (current) statesByCountry = { countryId: id, states: null };
        },
      );

    return () => {
      current = false;
    };
  });

  function handleCountrySelect(country: CountryProps) {
    selectedCountry = country;
    selectedState = null; // Reset state when country changes
    onCountryChange?.(country);
    onStateChange?.(null);
  }

  function handleStateSelect(state: StateProps) {
    selectedState = state;
    onStateChange?.(state);
  }
</script>

<div class={["grid gap-4", availableStates?.length ? "grid-cols-2" : "grid-cols-1"]}>
  <!--  Country Selector  -->
  <Popover.Root
    open={openCountryDropdown}
    onOpenChange={(open) => {
      openCountryDropdown = open;
      if (open) void loadCountries();
    }}
  >
    <Popover.Trigger>
      {#snippet child({ props })}
        <Button
          {...props}
          variant="outline"
          role="combobox"
          aria-expanded={openCountryDropdown}
          {disabled}
          class="w-full min-w-0 justify-between"
        >
          {#if selectedCountry}
            <div class="flex min-w-0 items-center gap-2">
              <span>{selectedCountry.emoji}</span>
              <span class="truncate">{selectedCountry.name}</span>
            </div>
          {:else}
            <span class="truncate">Select Country...</span>
          {/if}
          <ChevronsUpDown class="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content
      class={["p-0", availableStates?.length ? "w-fit" : "w-96"]}
      align="start"
    >
      {#if countryLoadFailed}
        <div class="p-3">
          <Button variant="outline" size="sm" onclick={loadCountries}>Retry loading countries</Button>
        </div>
      {:else if countriesData}
        <Command.Root>
          <Command.Input placeholder="Search country..." />
          <Command.List>
            <Command.Empty>No country found.</Command.Empty>
            <Command.Group>
              <ScrollArea class="h-[300px]">
                {#each countriesData as country (country.id)}
                  <Command.Item
                    value={country.name}
                    onSelect={() => {
                      handleCountrySelect(country);
                      openCountryDropdown = false;
                    }}
                    class="flex cursor-pointer items-center justify-between text-sm"
                  >
                    <div class="flex items-center gap-2">
                      <span>{country.emoji}</span>
                      <span>{country.name}</span>
                    </div>
                    <Check
                      class={cn(
                        "h-4 w-4",
                        selectedCountry?.id === country.id
                          ? "opacity-100"
                          : "opacity-0",
                      )}
                    />
                  </Command.Item>
                {/each}
                <Scrollbar orientation="vertical" />
              </ScrollArea>
            </Command.Group>
          </Command.List>
        </Command.Root>
      {:else}
        <p role="status" class="p-3 text-sm text-muted-foreground">Loading countries…</p>
      {/if}
    </Popover.Content>
  </Popover.Root>

  <!-- State Selector - Only shown if selected country has states -->
  {#if availableStates === null}
    <Button variant="outline" onclick={() => stateLoadAttempt++} {disabled}>Retry loading states</Button>
  {:else if countryId !== undefined && availableStates === undefined}
    <p role="status" class="self-center text-sm text-muted-foreground">Loading states…</p>
  {:else if availableStates?.length}
    <Popover.Root
      open={openStateDropdown}
      onOpenChange={(open) => (openStateDropdown = open)}
    >
      <Popover.Trigger>
        {#snippet child({ props })}
          <Button
            {...props}
            variant="outline"
            role="combobox"
            aria-expanded={openStateDropdown}
            {disabled}
            class="w-full min-w-0 justify-between"
          >
            {#if selectedState}
              <span class="truncate">{selectedState.name}</span>
            {:else}
              <span class="truncate">Select State...</span>
            {/if}
            <ChevronsUpDown class="h-4 w-4 shrink-0 opacity-50" />
          </Button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content class="p-0" align="start">
        <Command.Root>
          <Command.Input placeholder="Search state..." />
          <Command.List>
            <Command.Empty>No state found.</Command.Empty>
            <Command.Group>
              <ScrollArea class="h-[300px]">
                {#each availableStates as state (state.id)}
                  <Command.Item
                    value={state.name}
                    onSelect={() => {
                      handleStateSelect(state);
                      openStateDropdown = false;
                    }}
                    class="flex cursor-pointer items-center justify-between text-sm"
                  >
                    <span>{state.name}</span>
                    <Check
                      class={cn(
                        "h-4 w-4",
                        selectedState?.id === state.id
                          ? "opacity-100"
                          : "opacity-0",
                      )}
                    />
                  </Command.Item>
                {/each}
                <Scrollbar orientation="vertical" />
              </ScrollArea>
            </Command.Group>
          </Command.List>
        </Command.Root>
      </Popover.Content>
    </Popover.Root>
  {/if}
</div>
