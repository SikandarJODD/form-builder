<script lang="ts">
	import FileCode from "@lucide/svelte/icons/file-code";
	import FileText from "@lucide/svelte/icons/file-text";
	import Terminal from "@lucide/svelte/icons/terminal";
	import SvelteIcon from "#lib/components/icons/svelte-icon.svelte";
	import TypeScript from "#lib/components/icons/typescript.svelte";
	import Root from "../code-block/code-block.svelte";
	import Header from "../code-block/code-block-header.svelte";
	import Title from "../code-block/code-block-title.svelte";
	import Actions from "../code-block/code-block-actions.svelte";
	import CopyButton from "../code-block/code-block-copy-button.svelte";
	import HighlightedCode from "./highlighted-code.svelte";
	import CodeBlockOverflow from "./code-block-overflow.svelte";
	import type { CodeBlock as CodeBlockData } from "./types.js";

	let { code }: { code: CodeBlockData } = $props();
</script>

<div class="w-full">
	<Root>
		<Header>
			<Title>
				{#if code.lang === "typescript"}
					<TypeScript class="size-4" aria-hidden="true" />
				{:else if code.lang === "css"}
					<FileCode class="size-4" aria-hidden="true" />
				{:else if code.lang === "markdown"}
					<FileText class="size-4" aria-hidden="true" />
				{:else if code.lang === "bash"}
					<Terminal class="size-4" aria-hidden="true" />
				{:else}
					<SvelteIcon class="size-4" aria-hidden="true" />
				{/if}
				<span class="text-sm font-normal">{code.filename}</span>
			</Title>
			<Actions>
				<CopyButton value={code.filecode} />
			</Actions>
		</Header>

		{#if code.isExpand}
			<CodeBlockOverflow collapsed={true}>
				<HighlightedCode
					code={code.filecode}
					lang={code.lang}
					highlight={code.highlight}
					hideLines={false}
				/>
			</CodeBlockOverflow>
		{:else}
			<HighlightedCode
				code={code.filecode}
				lang={code.lang}
				highlight={code.highlight}
				hideLines={false}
			/>
		{/if}
	</Root>
</div>
