<script lang="ts">
  import type { Snippet } from "svelte";
  import * as Sidebar from "#lib/components/ui/sidebar/index.ts";
  import { page } from "$app/state";
  // import { Rocket, House, Download, BookOpen, Sparkles } from "@lucide/svelte";
  import Rocket from "@lucide/svelte/icons/rocket";
  import House from "@lucide/svelte/icons/house";
  import Download from "@lucide/svelte/icons/download";
  import BookOpen from "@lucide/svelte/icons/book-open";
  import Sparkles from "@lucide/svelte/icons/sparkles";
  import Code2 from "@lucide/svelte/icons/code-2";

  let { children }: { children: Snippet } = $props();

  const docNav = [
    {
      title: "Getting Started",
      items: [
        { title: "Documentation", url: "/playground/docs", icon: House },
        { title: "Introduction", url: "/playground/docs/introduction", icon: BookOpen },
        { title: "Features", url: "/playground/docs/features", icon: Sparkles },
        { title: "Installation", url: "/playground/docs/installation", icon: Download },
        { title: "Usage Guide", url: "/playground/docs/usage", icon: Code2 },
      ],
    },
    {
      title: "Resources",
      items: [
        { title: "Open Builder", url: "/playground", icon: Rocket },
        { title: "Component Docs", url: "/docs/components/password-input", icon: BookOpen },
      ],
    },
  ];

  // Check if current path matches the nav item
  function isActive(url: string): boolean {
    return page.url.pathname === url;
  }
</script>

<Sidebar.Provider>
  <div class="flex min-h-screen w-full">
    <!-- Sidebar -->
    <Sidebar.Root class="border-r">
      <Sidebar.Content class='mt-16'>
        <div class="px-3 py-4">
          {#each docNav as section (section.title)}
            <Sidebar.Group>
              <Sidebar.GroupLabel
                class="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                {section.title}
              </Sidebar.GroupLabel>
              <Sidebar.GroupContent>
                <Sidebar.Menu>
                  {#each section.items as item (item.url)}
                    {@const Icon = item.icon}
                    <Sidebar.MenuItem>
                      <a
                        href={item.url}
                        class="flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground {isActive(
                          item.url
                        )
                          ? 'bg-accent text-accent-foreground'
                          : 'text-muted-foreground'}"
                      >
                        <Icon class="h-4 w-4" />
                        <span>{item.title}</span>
                      </a>
                    </Sidebar.MenuItem>
                  {/each}
                </Sidebar.Menu>
              </Sidebar.GroupContent>
            </Sidebar.Group>
          {/each}
        </div>
      </Sidebar.Content>

      <Sidebar.Footer class="border-t p-4">
        <div class="text-xs text-muted-foreground">
          <p>Form Builder</p>
        </div>
      </Sidebar.Footer>
    </Sidebar.Root>

    <!-- Main Content Area -->
    <Sidebar.Inset class="flex-1">
      <div class="flex h-14 items-center border-b px-6">
        <Sidebar.Trigger />
        <div class="ml-4">
          <h1 class="text-lg font-semibold">Playground Documentation</h1>
        </div>
      </div>

      <main class="flex-1">
        {@render children()}
      </main>
    </Sidebar.Inset>
  </div>
</Sidebar.Provider>
