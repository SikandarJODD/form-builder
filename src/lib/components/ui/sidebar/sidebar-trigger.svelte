<script lang="ts">
	import { Button, type ButtonElementProps } from "#lib/components/ui/button/index.js";
	import { cn } from "#lib/utils.js";
	import PanelLeftIcon from "@lucide/svelte/icons/panel-left";
	import { useSidebar } from "./context.svelte.js";

	let {
		ref = $bindable(null),
		class: className,
		onclick,
		...restProps
	}: ButtonElementProps = $props();

	const sidebar = useSidebar();

	const handleClick: NonNullable<ButtonElementProps["onclick"]> = (event) => {
		onclick?.(event);
		sidebar.toggle();
	};
</script>

<Button
	bind:ref
	data-sidebar="trigger"
	data-slot="sidebar-trigger"
	variant="ghost"
	size="icon"
	class={cn("size-7", className)}
	type="button"
	onclick={handleClick}
	{...restProps}
>
	<PanelLeftIcon />
	<span class="sr-only">Toggle Sidebar</span>
</Button>
