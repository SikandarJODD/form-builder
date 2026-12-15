<script lang="ts">
  import { toBuilderRows, type FormDraft } from "#lib/ai/form-output.ts";
  import { generateForm } from "#lib/ai/generate-form.remote.ts";
  import {
    decryptKey,
    encryptKey,
    savedOpenRouterKey,
  } from "#lib/ai/key-storage.ts";
  import * as Bubble from "#lib/components/ui/bubble/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import * as Empty from "#lib/components/ui/empty/index.js";
  import { Input } from "#lib/components/ui/input/index.js";
  import * as Item from "#lib/components/ui/item/index.js";
  import * as Message from "#lib/components/ui/message/index.js";
  import * as MessageScroller from "#lib/components/ui/message-scroller/index.js";
  import PromptInput from "#lib/components/ui/prompt-input/prompt-input.svelte";
  import Sparkles from "@lucide/svelte/icons/sparkles";
  import { formV2 } from "../state/form-v2.svelte";
  import { cn } from "cn";

  let apiKey = $state("");
  let keyInput = $state("");
  let passphrase = $state("");
  let keyError = $state("");
  let keyPending = $state(false);

  let prompt = $state("");
  let pending = $state(false);
  let requestError = $state("");
  let messages = $state<{ text: string; role: "user" | "assistant" }[]>([]);
  // let messages = $state<{ text: string; role: "user" | "assistant" }[]>([
  //   { role: "user", text: "Make a signup form for a pottery workshop." },
  //   { role: "assistant", text: "I added name, email, and a session picker." },
  //   {
  //     role: "user",
  //     text: "Add an optional field for accessibility requests and leave enough room for people to explain what they need.",
  //   },
  //   {
  //     role: "assistant",
  //     text: "I added a full-width field for accessibility requests below the session picker.",
  //   },
  //   { role: "user", text: "Can people bring a guest?" },
  //   { role: "assistant", text: "I added a checkbox for bringing a guest." },
  // ]);
  let draft = $state.raw<FormDraft>([]);
  const hasSavedKey = $derived(Boolean(savedOpenRouterKey.current));

  async function useKey(event: SubmitEvent) {
    event.preventDefault();
    if (keyPending) return;
    const saved = savedOpenRouterKey.current;
    const enteredKey = keyInput.trim();
    if (!passphrase.trim() || (!saved && !enteredKey)) {
      keyError = "enter your key and a passphrase";
      return;
    }

    keyPending = true;
    keyError = "";
    try {
      if (saved) {
        apiKey = await decryptKey(saved, passphrase);
      } else {
        savedOpenRouterKey.current = await encryptKey(enteredKey, passphrase);
        if (!savedOpenRouterKey.current) {
          keyError = "couldn’t save the encrypted key in this browser";
          return;
        }
        apiKey = enteredKey;
      }
      passphrase = "";
      keyInput = "";
      requestError = "";
    } catch {
      keyError = saved
        ? "couldn’t use the saved key. check your passphrase."
        : "couldn’t encrypt the key";
    } finally {
      keyPending = false;
    }
  }

  function removeKey() {
    savedOpenRouterKey.current = null;
    apiKey = "";
    passphrase = "";
    keyError = "";
    requestError = "";
  }

  async function send(text: string) {
    if (!apiKey || pending) return;

    pending = true;
    requestError = "";
    messages.push({ text, role: "user" });
    try {
      const result = await generateForm({ apiKey, prompt: text, draft });
      if (!result.output) {
        requestError = result.error;
        return;
      }
      messages.push({ text: result.output.message, role: "assistant" });
      if (result.output.rows.length) {
        formV2.rows = toBuilderRows(result.output.rows);
        draft = result.output.rows;
      }
      prompt = "";
    } catch {
      requestError = "couldn’t reach the generator. try again.";
    } finally {
      pending = false;
    }
  }
</script>

<section
  class="flex h-full min-h-0 min-w-0 flex-col"
  aria-label="ai form generation"
>
  <MessageScroller.Provider autoScroll>
    <MessageScroller.Root class="h-auto flex-1">
      <MessageScroller.Viewport>
        <MessageScroller.Content
          role="log"
          aria-label="form generation chat"
          class="gap-2.5 py-3 pl-2"
        >
          {#if messages.length === 0}
            <Empty.Root class="flex-1 gap-3 p-2 md:p-3">
              <Empty.Header class="gap-1.5">
                <Empty.Media variant="icon" class="mb-1">
                  <Sparkles aria-hidden="true" strokeWidth={1.5} />
                </Empty.Media>
                <Empty.Title class="text-sm">generate a form</Empty.Title>
                <Empty.Description class="text-xs">
                  What should your form ask?
                </Empty.Description>
                <Empty.Description class="text-xs">
                  Form generation is free with <code>openrouter/free</code>.
                </Empty.Description>
              </Empty.Header>
            </Empty.Root>
          {/if}

          {#each messages as message, index (index)}
            <MessageScroller.Item messageId={String(index)}>
              <Message.Root align={message.role === "user" ? "end" : "start"}>
                <Message.Content>
                  <Bubble.Root
                    variant={message.role === "user" ? "secondary" : "muted"}
                    class="max-w-[95%]"
                  >
                    <Bubble.Content
                      class={cn("whitespace-pre-wrap text-xs rounded-lg")}
                    >
                      {message.text}
                    </Bubble.Content>
                  </Bubble.Root>
                </Message.Content>
              </Message.Root>
            </MessageScroller.Item>
          {/each}
        </MessageScroller.Content>
      </MessageScroller.Viewport>
    </MessageScroller.Root>
  </MessageScroller.Provider>

  <div class="flex max-h-full shrink-0 flex-col gap-1 p-2.5">
    <Item.Root
      variant="outline"
      size="xs"
      class="min-h-0 overflow-y-auto rounded-xl"
    >
      <Item.Content class="pt-1">
        <Item.Title class="text-xs">Openrouter API Key</Item.Title>
        {#if apiKey}
          <Item.Description class="text-xs">
            ready · openrouter/free
          </Item.Description>
        {/if}
      </Item.Content>

      {#if apiKey}
        <Item.Actions>
          <Button
            size="sm"
            variant="ghost"
            disabled={pending}
            onclick={removeKey}
          >
            remove key
          </Button>
        </Item.Actions>
      {:else}
        <form class="grid w-full gap-2" onsubmit={useKey}>
          {#if !hasSavedKey}
            <Input
              type="password"
              aria-label="openrouter api key"
              placeholder="paste api key"
              data-1p-ignore
              spellcheck={false}
              maxlength={256}
              required
              disabled={keyPending}
              bind:value={keyInput}
              class="h-8 pointer-coarse:text-base"
            />
          {/if}
          <Input
            type="password"
            aria-label={hasSavedKey
              ? "saved key passphrase"
              : "encryption passphrase"}
            aria-invalid={keyError ? true : undefined}
            placeholder={hasSavedKey ? "passphrase" : "create a passphrase"}
            autocomplete={hasSavedKey ? "current-password" : "new-password"}
            minlength={hasSavedKey ? undefined : 12}
            maxlength={256}
            required
            disabled={keyPending}
            bind:value={passphrase}
            class="h-8 pointer-coarse:text-base"
          />
          {#if keyError}
            <p role="alert" class="text-xs text-destructive">{keyError}</p>
          {:else if !hasSavedKey}
            <p class="text-xs text-muted-foreground">
              use 12+ characters to encrypt your key on this device.
            </p>
          {/if}
          <div class="flex flex-wrap items-center gap-1">
            <Button
              type="submit"
              size="sm"
              variant="default"
              class="rounded-full"
              disabled={keyPending}
            >
              {keyPending
                ? "working…"
                : hasSavedKey
                  ? "use saved key"
                  : "save key"}
            </Button>
            {#if hasSavedKey}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={keyPending}
                onclick={removeKey}
              >
                remove key
              </Button>
            {:else}
              <Button
                size="sm"
                variant="link"
                href="https://openrouter.ai/keys"
                target="_blank"
                rel="noreferrer"
              >
                get a key
              </Button>
            {/if}
          </div>
        </form>
      {/if}
    </Item.Root>

    {#if requestError}
      <p role="alert" class="text-xs text-destructive">{requestError}</p>
      <!-- {:else if pending}
      <p role="status" class="text-xs text-muted-foreground">
        generating form…
      </p> -->
    {/if}

    <PromptInput
      bind:value={prompt}
      {pending}
      disabled={!apiKey}
      placeholder={apiKey
        ? "describe your form…"
        : hasSavedKey
          ? "enter your passphrase first"
          : "add your api key first"}
      onSend={send}
    />
  </div>
</section>
