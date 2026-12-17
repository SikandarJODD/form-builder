<script lang="ts">
  import type { Snippet } from "svelte";
  import * as Sidebar from "#lib/components/ui/sidebar/index.js";
  import DocsSidebar from "./sidebar.svelte";

  let { children }: { children: Snippet } = $props();
</script>

<Sidebar.Provider class="min-h-[calc(100svh-65px)] sm:min-h-[calc(100svh-57px)]">
  <DocsSidebar />
  <Sidebar.Inset class="min-w-0">
    <div class="px-4 pt-4 md:hidden">
      <Sidebar.Trigger />
    </div>
    <div class="mx-auto w-full min-w-0 max-w-3xl px-4 py-10 sm:px-8 sm:py-14">
      {@render children()}
    </div>
  </Sidebar.Inset>
</Sidebar.Provider>
