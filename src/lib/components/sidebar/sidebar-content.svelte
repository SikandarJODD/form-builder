<script lang="ts">
  import { page } from "$app/state";
  import * as Sidebar from "#lib/components/ui/sidebar/index.js";

  const sidebar = Sidebar.useSidebar();
  const groups = [
    {
      title: "Getting Started",
      items: [{ title: "Introduction", url: "/docs/intro" }],
    },
    {
      title: "Components",
      items: [
        { title: "Location Input", url: "/components/location-input" },
        { title: "Password Input", url: "/components/password-input" },
      ],
    },
  ];
</script>

<Sidebar.Content>
  <nav aria-label="Documentation">
    {#each groups as group (group.title)}
      <Sidebar.Group>
        <Sidebar.GroupLabel>{group.title}</Sidebar.GroupLabel>
        <Sidebar.GroupContent>
          <Sidebar.Menu>
            {#each group.items as item (item.url)}
              {@const active = page.url.pathname.replace(/\/$/, "") === item.url}
              <Sidebar.MenuItem>
                <Sidebar.MenuButton isActive={active}>
                  {#snippet child({ props })}
                    <a
                      {...props}
                      href={item.url}
                      aria-current={active ? "page" : undefined}
                      onclick={() => sidebar.setOpenMobile(false)}
                    >
                      {item.title}
                    </a>
                  {/snippet}
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            {/each}
          </Sidebar.Menu>
        </Sidebar.GroupContent>
      </Sidebar.Group>
    {/each}
  </nav>
</Sidebar.Content>
