<script>
  import * as Accordion from "#lib/components/ui/accordion/index.ts";
  import Section from "./Section.svelte";
  let faqs = [
    {
      question: "What is this tool for?",
      answer: `Build a SvelteKit form visually, then export a shadcn-svelte form with remote functions or Superforms, or a plain SvelteKit remote form.`,
    },
    {
      question: "Is this tool free?",
      answer: `Yes, this tool is completely free and open-source.`,
    },
    {
      question: "How often is it updated?",
      answer: `I strive to update it weekly based on user feedback, but I guarantee at least a monthly update.`,
    },
    {
      question: "How do I use templates?",
      answer: `In the playground, open the Templates tab and pick a starting form. You can customize its fields in the editor.`,
    },
    {
      question: "Can I save my forms?",
      answer: `Yes. Save a form by name and reopen it under Templates in the same browser.`,
    },
    {
      question: "I encountered a bug; what should I do?",
      answer: `Please DM me or open an issue on GitHub, and I'll address it as soon as possible.`,
    },
  ];
</script>

<Section title="FAQ" subtitle="Frequently asked questions">
  <div class="mx-auto my-12 md:max-w-[800px]">
    <Accordion.Root
      type="single"
      class="flex w-full flex-col items-center justify-center space-y-2"
    >
      {#each faqs as faq (faq.question)}
        <Accordion.Item
          value={faq.question}
          class="w-full border rounded-lg overflow-hidden"
        >
          <Accordion.Trigger class="px-4">
            {faq.question}
          </Accordion.Trigger>
          <Accordion.Content class="px-4">{faq.answer}</Accordion.Content>
        </Accordion.Item>
      {/each}
    </Accordion.Root>
    <div class="mt-8 text-center">
      <p class="text-muted-foreground">
        Have more questions? Please DM me on <a
          href="https://x.com/Sikandar_Bhide"
          target="_blank"
          class="underline text-primary">@Sikandar_Bhide</a
        >
        or create an issue on
        <a
          href="https://github.com/SikandarJODD/form-builder"
          target="_blank"
          class="underline text-primary">GitHub</a
        >.
      </p>
    </div>
  </div>
</Section>
