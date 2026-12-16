<script lang="ts">
  import {
    applyContentEdits,
    toBuilderRows,
    toFormDraft,
  } from "#lib/ai/form-output.ts";
  import { generateForm } from "#lib/ai/generate-form.remote.ts";
  import {
    decryptKey,
    encryptKey,
    savedOpenRouterKey,
  } from "#lib/ai/key-storage.ts";
  import * as Bubble from "#lib/components/ui/bubble/index.js";
  import { Button } from "#lib/components/ui/button/index.js";
  import { CoolSpinner } from "#lib/components/ui/cool-spinner/index.js";
  import * as Empty from "#lib/components/ui/empty/index.js";
  import { Input } from "#lib/components/ui/input/index.js";
  import * as Item from "#lib/components/ui/item/index.js";
  import * as Message from "#lib/components/ui/message/index.js";
  import * as MessageScroller from "#lib/components/ui/message-scroller/index.js";
  import PromptInput from "#lib/components/ui/prompt-input/prompt-input.svelte";
  import * as Trace from "#lib/components/ui/trace/index.js";
  import CircleAlert from "@lucide/svelte/icons/circle-alert";
  import LayoutList from "@lucide/svelte/icons/layout-list";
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
  let requestError = $state<{ message: string; canRetry: boolean } | null>(
    null,
  );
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
  const hasSavedKey = $derived(Boolean(savedOpenRouterKey.current));
  const hasForm = $derived(formV2.rows.some((row) => row.fields.length > 0));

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
      requestError = null;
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
    requestError = null;
  }

  function trackEvent(name: string, props: Record<string, string>) {
    const { stonks } = window as Window & {
      stonks?: { event: (name: string, props: Record<string, string>) => void };
    };
    try {
      stonks?.event(name, props);
    } catch {
      // Analytics should never interrupt form generation.
    }
  }

  function promptTopic(text: string) {
    if (/\b(feedback|survey|review|evaluation)\b/i.test(text)) return "feedback";
    if (/\b(sign[ -]?ups?|register|registration|rsvp|enroll?(?:ment)?)\b/i.test(text)) return "signup";
    if (/\b(contact|inquiry|enquiry|support)\b/i.test(text)) return "contact";
    return "other";
  }

  async function send(text: string, fromRetryButton = false) {
    if (!apiKey || pending) return;

    const lastMessage = messages.at(-1);
    const isRetry =
      requestError && lastMessage?.role === "user" && lastMessage.text === text;
    pending = true;
    requestError = null;
    if (!isRetry) messages.push({ text, role: "user" });
    if (!fromRetryButton) {
      trackEvent("ai:prompt-sent", { prompt_topic: promptTopic(text) });
    }
    try {
      const startingRows = JSON.stringify(formV2.rows);
      const startingFormId = formV2.currentFormId;
      const draft = toFormDraft(formV2.rows);
      const result = await generateForm({ apiKey, prompt: text, draft });
      if (!result.output) {
        requestError = {
          message: result.error,
          canRetry: result.canRetry ?? true,
        };
        trackEvent("ai:generation-failed", { reason: result.reason });
        return;
      }
      const { edits, rows: generatedRows, message } = result.output;
      if (edits?.length || generatedRows.length) {
        if (
          formV2.currentFormId !== startingFormId ||
          JSON.stringify(formV2.rows) !== startingRows
        ) {
          requestError = {
            message: "The form changed while AI was working. Retry to use the latest form.",
            canRetry: true,
          };
          return;
        }
        const rows = edits?.length
          ? applyContentEdits(formV2.rows, edits)
          : toBuilderRows(generatedRows);
        formV2.rows = rows;
        const fieldCount = rows
          .flatMap((row) => row.fields)
          .filter((field) => field.category !== "display").length;
        trackEvent("ai:generation-succeeded", { field_count: String(fieldCount) });
      }
      messages.push({ text: message, role: "assistant" });
      if (prompt.trim() === text) prompt = "";
    } catch {
      requestError = {
        message: "couldn’t reach the generator.",
        canRetry: true,
      };
      trackEvent("ai:generation-failed", { reason: "request_error" });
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
                <Empty.Title class="text-sm">
                  {hasForm ? "edit your form" : "generate a form"}
                </Empty.Title>
                <Empty.Description class="text-xs">
                  {hasForm ? "What would you like to change?" : "What should your form ask?"}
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

          {#if pending || requestError}
            <MessageScroller.Item messageId="generation-status" class="pr-2">
              <Trace.Root class="gap-1">
                {#if pending}
                  <Trace.Line status="running" role="status">
                    <Trace.Icon><CoolSpinner /></Trace.Icon>
                    <Trace.Title class="text-xs">
                      {hasForm ? "updating form…" : "generating form…"}
                    </Trace.Title>
                  </Trace.Line>
                {:else if requestError}
                  <Trace.Line status="error" role="alert" class="items-start">
                    <Trace.Icon><CircleAlert strokeWidth={1.5} /></Trace.Icon>
                    <Trace.Title class="whitespace-normal text-xs">
                      {requestError.message}
                    </Trace.Title>
                  </Trace.Line>
                  {@const lastMessage = messages.at(-1)}
                  {#if requestError.canRetry && lastMessage?.role === "user"}
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      class="self-start"
                      data-s-event="ai:retry-clicked"
                      onclick={() => send(lastMessage.text, true)}
                    >
                      retry
                    </Button>
                  {/if}
                {/if}
              </Trace.Root>
            </MessageScroller.Item>
          {/if}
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

    <PromptInput
      bind:value={prompt}
      {pending}
      disabled={!apiKey}
      placeholder={apiKey
        ? hasForm
          ? "describe what to change…"
          : "describe your form…"
        : hasSavedKey
          ? "enter your passphrase first"
          : "add your api key first"}
      onSend={send}
    />
  </div>
</section>
