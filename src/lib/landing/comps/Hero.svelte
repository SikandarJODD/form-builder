<script lang="ts">
  import Button from "#lib/components/ui/button/button.svelte";
  import HeartIcon from "@lucide/svelte/icons/heart";
  import ListChecksIcon from "@lucide/svelte/icons/list-checks";
  import PanelsTopLeftIcon from "@lucide/svelte/icons/panels-top-left";
  import SlidersHorizontalIcon from "@lucide/svelte/icons/sliders-horizontal";
  import SparklesIcon from "@lucide/svelte/icons/sparkles";
  import { onMount } from "svelte";
  import { Motion } from "motion-start";
  import NumberTicker from "#lib/components/magicui/NumberTicker/NumberTicker.svelte";
  import GridPattern from "#lib/components/magicui/GridPattern/GridPattern.svelte";
  import Sponsor from "#lib/components/icons/sponsor.svelte";

  const ease = [0.16, 1, 0.3, 1];
  const featureChips = [
    {
      label: "Generate with AI",
      icon: SparklesIcon,
      placement: "-top-7 right-full mr-4 -rotate-12",
      colors:
        "border-green-500 bg-green-100 text-green-500 dark:bg-green-900/40 dark:text-green-400",
    },
    {
      label: "shadcn + SPA forms",
      icon: PanelsTopLeftIcon,
      placement: "-top-7 left-full ml-4 rotate-12 flex-row-reverse",
      colors:
        "border-teal-500 bg-teal-100 text-teal-600 dark:bg-teal-900/40 dark:text-teal-400",
    },
    {
      label: "Customize fields",
      icon: SlidersHorizontalIcon,
      placement: "top-24 right-full mr-16 -rotate-12",
      colors:
        "border-yellow-500 bg-yellow-100/80 text-yellow-500 dark:bg-yellow-900/30 dark:text-yellow-400",
    },
    {
      label: "Schema validation",
      icon: ListChecksIcon,
      placement: "top-24 left-full ml-16 rotate-12 flex-row-reverse",
      colors:
        "border-orange-500 bg-orange-100 text-orange-500 dark:bg-orange-900/40 dark:text-orange-400",
    },
  ];
  let showFeatureChips = $state(false);
  let stats = $state({
    stars: 0,
    lastUpdate: "",
  });
  const getRelativeTime = (date: Date): string => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return "just now";

    const minutes = Math.floor(diffInSeconds / 60);
    if (diffInSeconds < 3600)
      return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;

    const hours = Math.floor(diffInSeconds / 3600);
    if (diffInSeconds < 86400)
      return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;

    const days = Math.floor(diffInSeconds / 86400);
    if (diffInSeconds < 604800)
      return `${days} ${days === 1 ? "day" : "days"} ago`;

    const weeks = Math.floor(diffInSeconds / 604800);
    if (diffInSeconds < 2592000)
      return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;

    const months = Math.floor(diffInSeconds / 2592000);
    if (diffInSeconds < 31536000)
      return `${months} ${months === 1 ? "month" : "months"} ago`;

    const years = Math.floor(diffInSeconds / 31536000);
    return `${years} ${years === 1 ? "year" : "years"} ago`;
  };
  const fetchGitHubData = async () => {
    try {
      let repoResponse = await fetch(
        "https://api.github.com/repos/sikandarjodd/form-builder",
      );
      const repoData = await repoResponse.json();

      const lastUpdateDate = new Date(repoData.pushed_at);

      stats.stars = repoData.stargazers_count;
      stats.lastUpdate = getRelativeTime(lastUpdateDate);
    } catch (error) {
      console.error("Error fetching GitHub data:", error);
    }
  };

  onMount(async () => {
    await fetchGitHubData();
  });
</script>

<div class="bg-background">
  <div class="relative isolate px-6 pt-0 md:pt-3 lg:px-8">
    <GridPattern
      width={40}
      height={40}
      strokeDashArray="4 2"
      class="mask-[radial-gradient(500px_circle_at_center,white,transparent)]"
    />
    <div class="mx-auto md:max-w-2xl py-24 sm:py-48 lg:py-50">
      <div class="mb-4 sm:mb-8 sm:flex sm:justify-center">
        <div class="z-10 flex items-center justify-center">
          {@render heropill()}
        </div>
      </div>
      <div class="text-center">
        <div class="relative">
          <ul
            class="hidden xl:block"
            style:visibility={showFeatureChips ? undefined : "hidden"}
          >
            {#each featureChips as chip, index (chip.label)}
              <Motion.li
                class="absolute flex items-center gap-1 whitespace-nowrap rounded-t-sm border-b border-dashed px-2 py-0.5 text-sm opacity-0 motion-reduce:transform-none! {chip.placement} {chip.colors}"
                initial={{ opacity: 0, y: 8 }}
                animate={showFeatureChips ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
                transition={{ delay: index * 0.05, duration: 0.3, ease }}
              >
                <chip.icon class="size-3.5" aria-hidden="true" />
                {chip.label}
              </Motion.li>
            {/each}
          </ul>
          {@render heroTitle()}
        </div>
        <div class="mt-6 flex items-center justify-center gap-x-2">
          {@render heroCTA()}
        </div>
      </div>
    </div>
  </div>
</div>

{#snippet heropill()}
  <Motion.div
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.8, ease }}
    class="flex items-center"
  >
    <div class="space-y-3">
      <p class="text-center text-xs text-muted-foreground">
        Last Update {stats.lastUpdate}
      </p>
      <div class="flex flex-col md:flex-row gap-3 md:gap-5">
        <div class={"z-10 flex -space-x-12 rtl:space-x-reverse"}>
          <a
            href="https://github.com/sponsors/SikandarJODD"
            target="_blank"
            class="group"
          >
            <Button
              class="h-9 sm:h-10 w-38 flex justify-start rounded-full border-2 border-white dark:border-gray-800 shadow-xs cursor-pointer z-10"
            >
              <HeartIcon />
              Sponsor
            </Button>
          </a>
          <a
            href="https://github.com/SikandarJODD/form-builder"
            target="_blank"
            class="h-9 sm:h-10 cursor-pointer flex w-auto items-center space-x-1 rounded-full bg-muted px-3 group border border-primary whitespace-pre z-50 shadow-xs hover:shadow-lg"
          >
            <p class="hidden md:flex font-medium text-primary text-sm">
              Star Project on GitHub
            </p>
            <div
              class="flex items-center rounded-full px-2 py-1 text-center font-medium text-sm"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                color="currentColor"
                fill="none"
                class="size-4 sm:size-5"
              >
                <path
                  d="M13.7276 3.44418L15.4874 6.99288C15.7274 7.48687 16.3673 7.9607 16.9073 8.05143L20.0969 8.58575C22.1367 8.92853 22.6167 10.4206 21.1468 11.8925L18.6671 14.3927C18.2471 14.8161 18.0172 15.6327 18.1471 16.2175L18.8571 19.3125C19.417 21.7623 18.1271 22.71 15.9774 21.4296L12.9877 19.6452C12.4478 19.3226 11.5579 19.3226 11.0079 19.6452L8.01827 21.4296C5.8785 22.71 4.57865 21.7522 5.13859 19.3125L5.84851 16.2175C5.97849 15.6327 5.74852 14.8161 5.32856 14.3927L2.84884 11.8925C1.389 10.4206 1.85895 8.92853 3.89872 8.58575L7.08837 8.05143C7.61831 7.9607 8.25824 7.48687 8.49821 6.99288L10.258 3.44418C11.2179 1.51861 12.7777 1.51861 13.7276 3.44418Z"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              <NumberTicker class="ml-1 tabular-nums" value={stats.stars} />
            </div>
          </a>
        </div>
      </div>
    </div>
  </Motion.div>
{/snippet}

{#snippet heroTitle()}
  <div class="flex w-full max-w-2xl flex-col space-y-4 overflow-hidden pt-2">
    <Motion.h1
      class="text-center text-4xl font-semibold leading-tight text-foreground sm:text-5xl md:text-6xl"
      initial={{ filter: "blur(10px)", opacity: 0, y: 50 }}
      animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
      transition={{
        duration: 1,
        ease,
        staggerChildren: 0.2,
      }}
    >
      {#each ["Svelte", "Form", "Builder"] as text, index}
        <Motion.span
          class="inline-block"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.8,
            delay: index * 0.2,
            ease,
          }}
        >
          {text}
        </Motion.span>
      {/each}
    </Motion.h1>
    <Motion.p
      class="mx-auto max-w-xl text-center leading-7 text-muted-foreground"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: 0.6,
        duration: 0.8,
        ease,
      }}
    >
      Generate plain SvelteKit forms or use{" "}
      <a
        href="https://next.shadcn-svelte.com"
        target="_blank"
        class="underline underline-offset-2 text-primary/90"
      >
        shadcn-svelte
      </a>
      with{" "}
      <a
        href="https://superforms.rocks"
        target="_blank"
        class="underline underline-offset-2 text-primary/90"
      >
        Superforms
      </a>.
    </Motion.p>
  </div>
{/snippet}

{#snippet heroCTA()}
  <Motion.div
    class="mx-auto mt-3 flex w-full sm:max-w-2xl flex-col items-center justify-center space-y-4 sm:mt-6 sm:flex-row sm:space-x-2 sm:space-y-0"
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.8, duration: 0.8, ease }}
    onUpdate={({ opacity }) => {
      if (typeof opacity === "number" && opacity >= 0.94) {
        showFeatureChips = true;
      }
    }}
  >
    <Button
      variant="default"
      href="/playground"
      class="rounded-full w-full sm:w-fit md:px-4"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 20 20"
      >
        <g fill="currentColor">
          <circle
            cx="14.5"
            cy="8.5"
            r="2.5"
            fill="currentColor"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
          ></circle><rect
            x="5"
            y="12"
            width="5"
            height="5"
            rx="1"
            ry="1"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            fill="currentColor"
          ></rect><path
            d="m5.1889,3.7146l-2.1169,3.5282c-.2.3333.0401.7572.4287.7572h4.2338c.3886,0,.6287-.424.4287-.7572l-2.1169-3.5282c-.1942-.3237-.6633-.3237-.8575,0Z"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            fill="currentColor"
          ></path>
        </g>
      </svg>
      Open Playground
    </Button>
    <Button
      class="font-normal rounded-full border border-secondary md:px-4"
      href="https://github.com/sponsors/SikandarJODD"
      variant="secondary"
      target="_blank"
      rel="noopener noreferrer"
    >
      <Sponsor />
      Support my work
    </Button>
  </Motion.div>
{/snippet}
