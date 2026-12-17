<script lang="ts">
	import FileCode from "@lucide/svelte/icons/file-code";
	import FileText from "@lucide/svelte/icons/file-text";
	import Terminal from "@lucide/svelte/icons/terminal";
	import { untrack } from "svelte";
	import SvelteIcon from "#lib/components/icons/svelte-icon.svelte";
	import TypeScript from "#lib/components/icons/typescript.svelte";
	import * as Frame from "#lib/components/ui/frame/index.js";
	import Button from "../button/button.svelte";
	import Root from "../code-block/code-block.svelte";
	import CopyButton from "../code-block/code-block-copy-button.svelte";
	import CodeBlockOverflow from "./code-block-overflow.svelte";
	import HighlightedCode from "./highlighted-code.svelte";
	import type { CodeBlock as CodeBlockData } from "./types.js";

	let { code }: { code: CodeBlockData } = $props();
	let isCollapsed = $state(untrack(() => code.isExpand ?? false));
</script>

<Frame.Root class="w-full rounded-xl p-0.5">
	<Frame.Header class="flex-row items-center justify-between gap-2 py-0 pr-1 pl-4">
		<div class="flex min-w-0 items-center gap-1.5">
			{#if code.lang === "typescript"}
				<TypeScript class="size-4 shrink-0" aria-hidden="true" />
			{:else if code.lang === "css"}
				<FileCode class="size-4 shrink-0" aria-hidden="true" />
			{:else if code.lang === "markdown"}
				<FileText class="size-4 shrink-0" aria-hidden="true" />
			{:else if code.lang === "bash"}
				<Terminal class="size-4 shrink-0" aria-hidden="true" />
			{:else}
				<SvelteIcon class="size-4 shrink-0" aria-hidden="true" />
			{/if}
			<Frame.Title class="text-primary truncate font-mono text-xs font-medium">
				{code.filename}
			</Frame.Title>
		</div>
		<div class="flex items-center gap-1">
			{#if code.isExpand}
				<Button variant="ghost" size="sm" onclick={() => (isCollapsed = !isCollapsed)}>
					{isCollapsed ? "Expand" : "Collapse"}
				</Button>
			{/if}
			<CopyButton value={code.filecode} size="icon-sm" class="text-muted-foreground" />
		</div>
	</Frame.Header>

	<Frame.Panel class="overflow-hidden p-0">
		{#if isCollapsed}
			<CodeBlockOverflow
				bind:collapsed={isCollapsed}
				class="max-h-[500px] overflow-auto scrollbar-none data-[collapsed=true]:overflow-y-hidden"
			>
				<Root class="min-h-50 rounded-none border-0 dark:bg-transparent">
					<HighlightedCode
						code={code.filecode}
						lang={code.lang}
						highlight={code.highlight}
						hideLines={code.hideLines}
						class="scrollbar-none"
					/>
				</Root>
			</CodeBlockOverflow>
		{:else}
			<div class="max-h-[600px] overflow-x-hidden overflow-y-auto scrollbar-none">
				<Root class="bg-background h-auto rounded-none border-0">
					<HighlightedCode
						code={code.filecode}
						lang={code.lang}
						highlight={code.highlight}
						hideLines={code.hideLines}
						class="bg-background scrollbar-none"
					/>
				</Root>
			</div>
		{/if}
	</Frame.Panel>
</Frame.Root>
