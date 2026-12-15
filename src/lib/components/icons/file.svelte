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
      d="M11.8 22.28c-3.78 0-5.67 0-6.84-1.17S3.8 18.05 3.8 14.28V9.74c0-3.74 0-5.6 1.16-6.77s3.02-1.2 6.76-1.23l1.71-.02v6.82h6.79v5.74c0 3.77 0 5.66-1.17 6.83s-3.06 1.17-6.83 1.17z"
      opacity=".2"
    /><path
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="1.5"
      d="m17.21 4.82l-.84-.85C15.39 3 14.9 2.52 14.3 2.23l-.46-.2c-.63-.2-1.32-.2-2.69-.2c-3.16 0-4.74 0-5.83.83a4 4 0 0 0-.7.7C3.8 4.45 3.8 6.03 3.8 9.2v5.09c0 3.77 0 5.66 1.17 6.83s3.06 1.17 6.83 1.17h.42c3.77 0 5.66 0 6.83-1.17s1.17-3.06 1.17-6.83V11.1c0-1.66 0-2.5-.32-3.24c-.31-.74-.9-1.33-2.1-2.49z"
    /><path
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="1.5"
      d="M13.22 2.34V4.8c0 1.88 0 2.83.58 3.41c.59.59 1.53.59 3.42.59h2.48"
    />
  </g>
</svg>
