<script lang="ts">
  import { resolve } from "$app/paths";
  import {
    applyContentEdits,
    toBuilderRows,
    toFormDraft,
  } from "#lib/ai/form-output.ts";
  import type { GenerateFormResult } from "#lib/ai/generate-form.server.ts";
  import {
    decryptKey,
    encryptKey,
    savedOpenRouterKey,
  } from "#lib/ai/key-storage.ts";
  import { listModels } from "#lib/ai/models.remote.ts";
  import { defaultModelId } from "#lib/ai/openrouter.ts";
  import { Badge } from "#lib/components/spell/badge/index.js";
  import * as AlertDialog from "#lib/components/ui/alert-dialog/index.js";
  import * as Bubble from "#lib/components/ui/bubble/index.js";
  import { Button, buttonVariants } from "#lib/components/ui/button/index.js";
  import { CoolSpinner } from "#lib/components/ui/cool-spinner/index.js";
  import Context from "#lib/components/ui/context/context.svelte";
  import { CopyButton } from "#lib/components/ui/copy-button/index.js";
  import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.js";
  import * as Empty from "#lib/components/ui/empty/index.js";
  import { Input } from "#lib/components/ui/input/index.js";
  import * as Item from "#lib/components/ui/item/index.js";
  import * as Message from "#lib/components/ui/message/index.js";
  import * as MessageScroller from "#lib/components/ui/message-scroller/index.js";
  import PromptInput from "#lib/components/ui/prompt-input/prompt-input.svelte";
  import * as Trace from "#lib/components/ui/trace/index.js";
  import Brain from "@lucide/svelte/icons/brain";
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import CircleAlert from "@lucide/svelte/icons/circle-alert";
  import FilePlus from "@lucide/svelte/icons/file-plus";
  import LayoutList from "@lucide/svelte/icons/layout-list";
  import RotateCcw from "@lucide/svelte/icons/rotate-ccw";
  import Sparkles from "@lucide/svelte/icons/sparkles";
  import { formV2 } from "../state/form-v2.svelte";
  import { cn } from "cn";
  import { parseJsonEventStream, uiMessageChunkSchema } from "ai";

  let apiKey = $state("");
  let keyInput = $state("");
  let passphrase = $state("");
  let keyError = $state("");
  let keyPending = $state(false);

  let prompt = $state("");
  let activeRequest = $state<AbortController | null>(null);
  const pending = $derived(activeRequest !== null);
  let modelId = $state(defaultModelId);
  let modelSelectorOpen = $state(false);
  let resetOpen = $state(false);
  let models = $state<Awaited<ReturnType<typeof listModels>>>([]);
  let modelsPending = $state(false);
  let modelsFailed = $state(false);
  const defaultModelName = "OpenRouter Free";
  const selectedModel = $derived(models.find((model) => model.id === modelId));
  const modelName = $derived(selectedModel?.name ?? defaultModelName);
  let reasoning = $state("");
  let lastUsage = $state<{ modelId: string; input: number; output: number; reasoning?: number } | null>(null);
  const price = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 6,
  });
  let requestError = $state<{
    message: string;
    canRetry: boolean;
    messageIndex: number;
  } | null>(null);
  let messages = $state<{ text: string; role: "user" | "assistant"; reasoning?: string }[]>([]);
  const hasSavedKey = $derived(Boolean(savedOpenRouterKey.current));
  const hasForm = $derived(formV2.rows.some((row) => row.fields.length > 0));

  async function loadModels(open: boolean) {
    if (!open || modelsPending || models.length > 0) return;
    const retry = modelsFailed;
    modelsPending = true;
    modelsFailed = false;
    try {
      const catalog = listModels();
      if (retry) await catalog.refresh();
      models = await catalog;
    } catch {
      modelId = defaultModelId;
      modelsFailed = true;
    } finally {
      modelsPending = false;
    }
  }

  function handleKeyFieldKeydown(event: KeyboardEvent) {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    void useKey();
  }

  async function useKey() {
    if (keyPending) return;
    const saved = savedOpenRouterKey.current;
    const enteredKey = keyInput.trim();
    if (!passphrase.trim() || (!saved && !enteredKey)) {
      keyError = "enter your key and a passphrase";
      return;
    }
    if (!saved && passphrase.length < 12) {
      keyError = "use at least 12 characters for your passphrase";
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

  function stopGeneration() {
    activeRequest?.abort();
    activeRequest = null;
    reasoning = "";
  }

  function startFresh() {
    resetOpen = false;
    modelSelectorOpen = false;
    stopGeneration();
    messages = [];
    lastUsage = null;
    prompt = "";
    requestError = null;
    formV2.reset();
  }

  function retryMessage(index: number) {
    const userIndex = messages[index]?.role === "assistant" ? index - 1 : index;
    const userMessage = messages[userIndex];
    if (userMessage?.role === "user") void send(userMessage.text, index);
  }

  async function send(text: string, retryIndex?: number) {
    if (!apiKey || activeRequest) return;

    const controller = new AbortController();
    const lastMessage = messages.at(-1);
    const messageIndex = retryIndex ?? (
      lastMessage?.role === "user" && lastMessage.text === text
        ? messages.length - 1
        : messages.length
    );
    activeRequest = controller;
    reasoning = "";
    requestError = null;
    if (messageIndex === messages.length) messages.push({ text, role: "user" });
    if (retryIndex === undefined) {
      trackEvent("ai:prompt-sent", { prompt_topic: promptTopic(text) });
    }
    try {
      const startingRows = JSON.stringify(formV2.rows);
      const startingFormId = formV2.currentFormId;
      const draft = toFormDraft(formV2.rows);
      const requestModelId = modelId;
      const response = await fetch(resolve("/api/ai/generate-form"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey,
          prompt: text,
          draft,
          modelId: requestModelId,
          enableReasoning: selectedModel?.supportsReasoning,
        }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) throw new Error("Form generation request failed");
      const stream = parseJsonEventStream({ stream: response.body, schema: uiMessageChunkSchema });
      const reader = stream.getReader();
      let result: GenerateFormResult | undefined;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (controller.signal.aborted) return;
          if (done) break;
          if (!value.success) throw value.error;
          const part = value.value;
          switch (part.type) {
            case "reasoning-delta":
              reasoning += part.delta;
              break;
            case "data-reasoning-reset":
              reasoning = "";
              break;
            case "data-form-result":
              result = part.data as GenerateFormResult;
              break;
            case "error":
              throw new Error(part.errorText);
          }
        }
      } finally {
        reader.releaseLock();
      }
      if (!result) throw new Error("Form generation ended without a result");
      if (!result.output) {
        requestError = {
          message: result.error,
          canRetry: result.canRetry ?? true,
          messageIndex,
        };
        trackEvent("ai:generation-failed", { reason: result.reason });
        return;
      }
      lastUsage = result.usage ? { modelId: requestModelId, ...result.usage } : null;
      const { edits, rows: generatedRows, message } = result.output;
      if (edits?.length || generatedRows.length) {
        if (
          formV2.currentFormId !== startingFormId ||
          JSON.stringify(formV2.rows) !== startingRows
        ) {
          requestError = {
            message: "The form changed while AI was working. Retry to use the latest form.",
            canRetry: true,
            messageIndex,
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
      const reply = { text: message, role: "assistant", reasoning: reasoning.trim() } as const;
      if (messages[messageIndex]?.role === "assistant") {
        messages[messageIndex] = reply;
      } else {
        messages.push(reply);
      }
      if (prompt.trim() === text) prompt = "";
    } catch {
      if (controller.signal.aborted) return;
      requestError = {
        message: "couldn’t reach the generator.",
        canRetry: true,
        messageIndex,
      };
      trackEvent("ai:generation-failed", { reason: "request_error" });
    } finally {
      if (activeRequest === controller) {
        activeRequest = null;
        reasoning = "";
      }
    }
  }
</script>

{#snippet reasoningTrace(text: string, running = false)}
  <Trace.Collapsible open={running}>
    <Trace.CollapsibleTrigger type="button">
      <Trace.Line status={running ? "running" : undefined}>
        <Trace.Icon><Brain /></Trace.Icon>
        <Trace.Title class="text-xs">{running ? "Reasoning…" : "Reasoning"}</Trace.Title>
      </Trace.Line>
    </Trace.CollapsibleTrigger>
    <Trace.CollapsibleContent class="whitespace-pre-wrap text-xs">
      {text}
    </Trace.CollapsibleContent>
  </Trace.Collapsible>
{/snippet}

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
            <Empty.Root class="flex-1 gap-2 p-2">
              <Empty.Header class="gap-1">
                <Empty.Media variant="icon" class="mb-0.5">
                  <Sparkles aria-hidden="true" strokeWidth={1.5} />
                </Empty.Media>
                <Empty.Title class="text-sm">
                  {hasForm ? "edit your form" : "generate a form"}
                </Empty.Title>
                <Empty.Description class="text-xs">
                  {hasForm ? "What would you like to change?" : "What should your form ask?"}
                </Empty.Description>
              </Empty.Header>
            </Empty.Root>
          {/if}

          {#each messages as message, index (index)}
            <MessageScroller.Item messageId={String(index)}>
              <Message.Root align={message.role === "user" ? "end" : "start"}>
                <Message.Content class="gap-0.5">
                  {#if message.reasoning}
                    {@render reasoningTrace(message.reasoning)}
                  {/if}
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
                  <Message.Footer class="gap-0.5 px-0">
                    <CopyButton text={message.text} size="icon-xs" class="size-8" title="Copy message" />
                    {#if message.role === "assistant"}
                      <Button
                        type="button"
                        size="icon-xs"
                        class="size-8"
                        variant="ghost"
                        aria-label="Retry response"
                        title="Retry response"
                        disabled={pending || !apiKey}
                        data-s-event="ai:retry-clicked"
                        onclick={() => retryMessage(index)}
                      >
                        <RotateCcw />
                      </Button>
                    {/if}
                  </Message.Footer>
                </Message.Content>
              </Message.Root>
            </MessageScroller.Item>
          {/each}

          {#if pending || requestError}
            <MessageScroller.Item messageId="generation-status" class="pr-2">
              <Trace.Root class="gap-1">
                {#if pending && reasoning.trim()}
                  {@render reasoningTrace(reasoning, true)}
                {:else if pending}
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
                  {#if requestError.canRetry}
                    {@const { messageIndex } = requestError}
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      class="self-start"
                      disabled={!apiKey}
                      data-s-event="ai:retry-clicked"
                      onclick={() => retryMessage(messageIndex)}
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
    <div class="flex justify-end">
      <AlertDialog.Root
        bind:open={resetOpen}
        onOpenChange={(open) => {
          if (open) modelSelectorOpen = false;
        }}
      >
        <AlertDialog.Trigger
          class={buttonVariants({ variant: "secondary", size: "sm", class: "rounded-full text-muted-foreground" })}
          disabled={!hasForm && !messages.length && !prompt && !pending}
        >
          <FilePlus class="size-3.5" aria-hidden="true" />
          Start fresh
        </AlertDialog.Trigger>
        <AlertDialog.Content class="p-4">
          <AlertDialog.Header>
            <AlertDialog.Title>Start fresh?</AlertDialog.Title>
            <AlertDialog.Description>
              This clears the chat and resets the active form to a blank draft.
            </AlertDialog.Description>
          </AlertDialog.Header>
          <AlertDialog.Footer>
            <AlertDialog.Cancel class="rounded-full">Cancel</AlertDialog.Cancel>
            <AlertDialog.Action class="rounded-full" onclick={startFresh}>
              Start fresh
            </AlertDialog.Action>
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </div>
    <Item.Root
      variant="outline"
      size="xs"
      class="min-h-0 overflow-y-auto rounded-xl"
    >
      <Item.Content class="pt-1">
        <Item.Title class="text-xs">Openrouter API Key</Item.Title>
        {#if apiKey}
          <Item.Description class="text-xs">
            ready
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
        <fieldset class="grid min-w-0 w-full gap-2" aria-label="OpenRouter key storage">
          {#if !hasSavedKey}
            <Input
              type="password"
              aria-label="openrouter api key"
              placeholder="paste api key"
              autocomplete="off"
              data-1p-ignore
              spellcheck={false}
              maxlength={256}
              required
              disabled={keyPending}
              bind:value={keyInput}
              onkeydown={handleKeyFieldKeydown}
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
            autocomplete="off"
            data-1p-ignore
            minlength={hasSavedKey ? undefined : 12}
            maxlength={256}
            required
            disabled={keyPending}
            bind:value={passphrase}
            onkeydown={handleKeyFieldKeydown}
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
              type="button"
              size="sm"
              variant="default"
              class="rounded-full"
              disabled={keyPending}
              onclick={useKey}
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
        </fieldset>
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
      onStop={stopGeneration}
    >
      {#snippet trailingActions()}
        <Context
          variant="ghost"
          class="rounded-full text-muted-foreground"
          side="top"
          limit={selectedModel?.contextLimit}
          usage={lastUsage?.modelId === modelId ? lastUsage : undefined}
        />
      {/snippet}
      {#snippet actions()}
        <DropdownMenu.Root bind:open={modelSelectorOpen} onOpenChange={loadModels}>
          <DropdownMenu.Trigger
            type="button"
            disabled={pending}
            aria-label={`Model selector: ${modelName}`}
            class={buttonVariants({
              variant: "ghost",
              size: "sm",
              class: "max-w-full gap-1.5 rounded-full px-2 text-xs",
            })}
          >
            <span class="truncate">{modelName}</span>
            <ChevronDown class="size-3.5" aria-hidden="true" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Content
            align="start"
            side="top"
            aria-label="Model selector"
            class="no-scrollbar scroll-fade max-h-[min(20rem,var(--bits-dropdown-menu-content-available-height))] w-72 max-w-[calc(100vw-2rem)] rounded-xl p-1.5 shadow-none scrollbar-none [--scroll-fade-size:0.5rem]"
          >
            <div class="flex items-center justify-between gap-2 px-2 py-1 text-xs">
              <span class="font-medium">Model selector</span>
              <span class="text-muted-foreground">USD / 1M tokens</span>
            </div>
            {#if modelsPending}
              <p role="status" class="px-2 py-1 text-xs text-muted-foreground">
                Loading models…
              </p>
            {/if}
            <DropdownMenu.RadioGroup bind:value={modelId} class="space-y-0.5">
              <DropdownMenu.RadioItem
                value={defaultModelId}
                closeOnSelect
                class="justify-between rounded-md py-1.5 text-xs"
              >
                {defaultModelName}
                <Badge
                  variant="emerald"
                  class="shrink-0 rounded-full py-0.5 font-mono text-[10px]"
                  aria-hidden="true"
                >
                  Free
                </Badge>
              </DropdownMenu.RadioItem>
              {#if models.length}
                <DropdownMenu.Separator class="my-0.5" />
              {/if}
              {#each models as model (model.id)}
                {@const isFree = model.inputPrice === 0 && model.outputPrice === 0}
                <DropdownMenu.RadioItem
                  value={model.id}
                  textValue={model.name}
                  closeOnSelect
                  class="min-h-8 justify-between gap-3 rounded-md py-1.5 text-xs leading-tight"
                >
                  <span class="min-w-0">
                    <span class="block">{model.name}</span>
                    <span class="block text-[11px] text-muted-foreground">{model.provider}</span>
                  </span>
                  {#if isFree}
                    <Badge variant="emerald" class="shrink-0 rounded-full py-0.5 font-mono text-[10px]">
                      Free
                    </Badge>
                  {:else}
                    <span class="max-w-[50%] shrink-0 text-right font-mono text-[11px] text-muted-foreground">
                      {price.format(model.inputPrice)} in / {price.format(model.outputPrice)} out
                    </span>
                  {/if}
                </DropdownMenu.RadioItem>
              {/each}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      {/snippet}
    </PromptInput>
    {#if modelsFailed}
      <p role="alert" class="px-2 text-xs text-destructive">
        Couldn’t load models. Using OpenRouter Free.
      </p>
    {/if}
  </div>
</section>
