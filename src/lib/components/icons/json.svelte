<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";

  let props: SVGAttributes<SVGSVGElement> = $props();
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width="1em"
  height="1em"
  viewBox="0 0 24 24"
  {...props}
>
  <!-- Icon from andrsrxn/icons by Andrés Raxón - https://github.com/andrsrxn/icons/blob/main/LICENSE --><g
    fill="none"
  >
    <path
      fill="currentColor"
      d="M3.8 13.02V9.5c0-3.46 0-5.19 1.01-6.32l.32-.32c1.12-1.02 2.85-1.04 6.31-1.07c.88-.01 1.32-.02 1.6.24l.09.08c.26.28.26.72.26 1.6v.84c0 1.89 0 2.83.58 3.41c.59.59 1.53.59 3.42.59h.75c.94 0 1.41 0 1.7.3c.3.29.3.76.3 1.7v2.48z"
      opacity=".2"
    /><path
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="1.5"
      d="M3.8 12.71V9.1c0-3.13 0-4.69.83-5.77a4 4 0 0 1 .75-.74c1.07-.82 2.63-.82 5.76-.82c1.35 0 2.03 0 2.66.2l.48.2c.6.3 1.07.78 2.04 1.74l.84.84l.56.55c1.2 1.16 1.79 1.74 2.1 2.49c.32.74.32 1.57.32 3.24v1.7"
    /><path
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="1.5"
      d="M13.19 2.27V4.7c0 1.9 0 2.84.58 3.42c.59.59 1.53.59 3.42.59h2.44m-9.25 8.22a2.4 2.4 0 0 0-1.68-.74c-.8 0-1.68.48-1.68 1.47c0 2.13 3.36.43 3.36 2.6c0 1-.86 1.55-1.68 1.55s-1.37-.27-1.75-.86m-5.42-.49c.04.29.25 1.35 1.42 1.35c1.18 0 1.78-.81 1.78-2.58v-2.04c0-.47 0-.7-.15-.85s-.38-.15-.85-.15h-1.3m9.96 2.79c0-1.54.94-2.79 2.1-2.79s2.11 1.25 2.11 2.79s-.94 2.78-2.1 2.78a1.9 1.9 0 0 1-1.51-.84c-.37-.5-.6-1.18-.6-1.94m6.39 2.82v-3.84c0-1.02 0-1.52.23-1.58c.24-.05.46.4.91 1.3l1.35 2.74c.45.9.68 1.36.9 1.3c.24-.05.24-.56.24-1.57v-3.87"
    />
  </g>
</svg>
