<script lang="ts">
  import "./layout.css";
  import { ModeWatcher, toggleMode } from "mode-watcher";
  import Navbar from "#lib/components/web/layouts/Navbar.svelte";
  import { Toaster } from "svelte-sonner";
  import { initAnalytics } from "#lib/analytics.ts";
  import { onMount } from "svelte";
  import { activeElement, PressedKeys } from "runed";

  let { children } = $props();

  onMount(() => {
    initAnalytics();
  });
  let keys = new PressedKeys();
  keys.onKeys(["d"], () => {
    if (
      activeElement.current?.localName === "input" ||
      activeElement.current?.localName === "textarea"
    )
      return;
    toggleMode();
  });
</script>

<Toaster position="top-center" />
<ModeWatcher defaultMode="dark" />
<Navbar />
{@render children()}
