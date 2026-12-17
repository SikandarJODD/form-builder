<script lang="ts">
  import * as Sidebar from "#lib/components/ui/sidebar/index.js";
  import SidebarHeader from "./sidebar-header.svelte";
  import SidebarContent from "./sidebar-content.svelte";
  import SidebarFooter from "./sidebar-footer.svelte";
</script>

<Sidebar.Root class="md:top-[57px] md:h-[calc(100svh-57px)]">
  <!-- <SidebarHeader /> -->
  <SidebarContent />
  <SidebarFooter />
  <!-- <Sidebar.Rail /> -->
</Sidebar.Root>
