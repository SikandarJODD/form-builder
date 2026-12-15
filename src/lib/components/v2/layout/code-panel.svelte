<script lang="ts">
  import BunIcon from "#lib/components/icons/bun.svelte";
  import FileIcon from "#lib/components/icons/file.svelte";
  import InstallIcon from "#lib/components/icons/install.svelte";
  import JsonIcon from "#lib/components/icons/json.svelte";
  import NpmIcon from "#lib/components/icons/npm.svelte";
  import PnpmIcon from "#lib/components/icons/pnpm.svelte";
  import SvelteIcon from "#lib/components/icons/svelte-icon.svelte";
  import TypeScriptIcon from "#lib/components/icons/typescript.svelte";
  import YarnIcon from "#lib/components/icons/yarn.svelte";
  import * as CodeBlock from "#lib/components/ui/code-block/index.ts";
  import * as Select from "#lib/components/ui/select/index.ts";
  import * as Tabs from "#lib/components/ui/tabs/index.ts";
  import { useHighlightedCode } from "#lib/hooks/use-highlighted-code.svelte.ts";
  import { watch } from "runed";
  import { formV2 } from "../state/form-v2.svelte";
  import { globalFormState } from "../state/global-state.svelte";
  import {
    trackV2CodeCopied,
    trackV2CodeGeneratedRemoteFunction,
    trackV2CodeGeneratedSuperforms,
  } from "../utils/analytics-v2";
  import { generateAllCode, type CodeTab } from "../utils/code-generator";

  const packageManagers = [
    { value: "npm", icon: NpmIcon },
    { value: "pnpm", icon: PnpmIcon },
    { value: "yarn", icon: YarnIcon },
    { value: "bun", icon: BunIcon },
  ] as const;

  let activeTab = $state<CodeTab>("client");
  let packageManager = $state<(typeof packageManagers)[number]>(
    packageManagers[0],
  );

  const schema = $derived(globalFormState.schema);
  const mode = $derived(globalFormState.mode);
  const serverFile = $derived(
    mode === "superforms" ? "+page.server.ts" : "form.remote.ts",
  );
  const tabs = $derived([
    {
      id: "client",
      label: "+page.svelte",
      language: "svelte",
      icon: SvelteIcon,
    },
    {
      id: "server",
      label: serverFile,
      language: "typescript",
      icon: TypeScriptIcon,
    },
    {
      id: "schema",
      label: "schema.ts",
      language: "typescript",
      icon: TypeScriptIcon,
    },
    { id: "json", label: "form.json", language: "json", icon: JsonIcon },
    { id: "install", label: "Install", language: "bash", icon: InstallIcon },
    {
      id: "structure",
      label: "File Structure",
      language: "text",
      icon: FileIcon,
    },
  ] satisfies {
    id: CodeTab;
    label: string;
    language: string;
    icon: typeof SvelteIcon;
  }[]);

  const generated = $derived(
    generateAllCode(formV2.rows, schema, mode, packageManager.value),
  );
  const code = $derived(generated[activeTab]);
  const lines = useHighlightedCode(
    () => code,
    () => tabs.find((tab) => tab.id === activeTab)?.language ?? "text",
  );

  watch(
    [() => mode, () => schema, () => formV2.allFields.length],
    ([selectedMode, selectedSchema, fieldCount]) => {
      if (selectedMode === "superforms") {
        trackV2CodeGeneratedSuperforms(selectedSchema, fieldCount);
      } else {
        trackV2CodeGeneratedRemoteFunction(selectedSchema, fieldCount, selectedMode);
      }
    },
  );
</script>

<Tabs.Root bind:value={activeTab} class="absolute inset-0 min-w-0 gap-1 p-2">
  <Tabs.List
    aria-label="Generated code files"
    class="h-auto w-full shrink-0 flex-wrap justify-start gap-1 px-1"
  >
    {#each tabs as tab (tab.id)}
      <Tabs.Trigger
        value={tab.id}
        class="h-auto flex-none gap-1 px-1.5 text-xs cursor-pointer"
      >
        <tab.icon aria-hidden="true" class="size-3.5" />
        {tab.label}
      </Tabs.Trigger>
    {/each}
  </Tabs.List>

  {#each tabs as tab (tab.id)}
    <Tabs.Content value={tab.id} class="min-h-0 min-w-0">
      {#if activeTab === tab.id}
        <CodeBlock.Root size="sm" class="h-full">
          <CodeBlock.Header class="group-data-[size=sm]/code-block:pt-1">
            <CodeBlock.Title class="font-mono">
              <tab.icon aria-hidden="true" />
              {tab.label}
            </CodeBlock.Title>

            <CodeBlock.Actions class="my-0">
              {#if tab.id === "install"}
                <Select.Root
                  type="single"
                  value={packageManager.value}
                  onValueChange={(value) => {
                    const selected = packageManagers.find(
                      (manager) => manager.value === value,
                    );
                    if (selected) packageManager = selected;
                  }}
                >
                  <Select.Trigger
                    aria-label="Package manager"
                    size="sm"
                    class="rounded-full shadow-none"
                  >
                    <span data-slot="select-value">
                      <packageManager.icon
                        class="size-3.5"
                        aria-hidden="true"
                      />
                      {packageManager.value}
                    </span>
                  </Select.Trigger>
                  <Select.Content align="end">
                    {#each packageManagers as manager (manager.value)}
                      <Select.Item value={manager.value} label={manager.value}>
                        <manager.icon aria-hidden="true" class="size-3.5" />
                        {manager.value}
                      </Select.Item>
                    {/each}
                  </Select.Content>
                </Select.Root>
              {/if}
              <CodeBlock.CopyButton
                size="icon-sm"
                value={code}
                onCopy={() => {
                  const file = tab.id;
                  if (
                    file === "client" ||
                    file === "server" ||
                    file === "schema"
                  ) {
                    trackV2CodeCopied(file, schema, mode);
                  }
                }}
              />
            </CodeBlock.Actions>
          </CodeBlock.Header>

          <CodeBlock.Content
            wrap
            lineNumbers={tab.id !== "structure"}
            class="flex-1 scrollbar-none group-data-[size=sm]/code-block:pb-1.5 group-data-[size=sm]/code-block:px-1"
          >
            {#each lines.current as line, index (index)}
              <CodeBlock.Line code={line} />
            {/each}
          </CodeBlock.Content>
        </CodeBlock.Root>
      {/if}
    </Tabs.Content>
  {/each}
</Tabs.Root>
