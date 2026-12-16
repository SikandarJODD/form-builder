<script lang="ts">
  import * as Popover from "#lib/components/ui/popover/index.ts";
  import { Calendar } from "#lib/components/ui/calendar/index.ts";
  import { buttonVariants } from "#lib/components/ui/button/index.ts";
  import CalendarIcon from "@lucide/svelte/icons/calendar";
  import {
    type DateValue,
    getLocalTimeZone,
    DateFormatter,
  } from "@internationalized/date";
  import { cn } from "#lib/utils.ts";

  interface Props {
    id?: string;
    value?: DateValue | undefined;
    placeholder?: string;
    disabled?: boolean;
    onValueChange?: (value: DateValue | undefined) => void;
  }

  let {
    id,
    value = $bindable(undefined),
    placeholder = "Pick a date",
    disabled = false,
    onValueChange,
  }: Props = $props();

  const df = new DateFormatter("en-US", {
    dateStyle: "long",
  });

  function handleValueChange(v: DateValue | undefined) {
    value = v;
    onValueChange?.(v);
  }
</script>

<Popover.Root>
  <Popover.Trigger
    {id}
    class={cn(
      buttonVariants({ variant: "outline" }),
      "w-full justify-start pl-4 text-left font-normal",
      !value && "text-muted-foreground",
    )}
    {disabled}
  >
    <span class="truncate">
      {value ? df.format(value.toDate(getLocalTimeZone())) : placeholder}
    </span>
    <CalendarIcon class="ml-auto size-4 shrink-0 opacity-50" aria-hidden="true" />
  </Popover.Trigger>
  <Popover.Content align="start" side="bottom" class="w-auto p-0">
    <Calendar type="single" bind:value onValueChange={handleValueChange} />
  </Popover.Content>
</Popover.Root>
