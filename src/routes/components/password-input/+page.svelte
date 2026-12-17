<script lang="ts">
  import { page } from "$app/state";
  import ComponentDocs from "#lib/components/main/component-docs.svelte";
  import { PasswordInput } from "#lib/components/main/password-input/index.js";

  let value = $state("");
  const usage = `<script lang="ts">
  import { PasswordInput } from "#lib/components/main/password-input/index.js";

  let password = $state("");
</` + `script>

<PasswordInput bind:value={password} placeholder="Enter your password" />`;
</script>

<ComponentDocs
  title="Password input"
  description="A password field with a button to show or hide its value."
  installationUrl={`${page.url.origin}/r/password-input.json`}
  {usage}
>
  <PasswordInput id="password-preview" bind:value placeholder="Enter your password" />
</ComponentDocs>
