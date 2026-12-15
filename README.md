# Svelte Form Builder

Build forms visually and export them to a SvelteKit project. Choose a shadcn-svelte form with remote functions or Superforms, or export a plain SvelteKit remote form. All exports support Zod 3, Zod 4, Valibot, and ArkType 3.

## Features

- Add and reorder fields, preview layouts, and start from templates.
- Save forms locally in your browser or share them by link.
- Export a page, server handler, validation schema, and setup instructions.

### Live Demo

Open the [Playground](https://svelte-form-builder.vercel.app/playground) or read the [docs](https://svelte-form-builder.vercel.app/playground/docs).

### Usage

1. Add fields and adjust their settings in the Playground.
2. Choose an export and a validator, then follow the Install tab.
3. Copy `+page.svelte`, `schema.ts`, and either `form.remote.ts` or `+page.server.ts` into the same route directory.

### Components

1. Password Input : [Visit](https://github.com/SikandarJODD/form-builder/blob/master/src/lib/components/templates/comps/PasswordInput.svelte)
2. Location Input : [Visit](https://svelte-form-builder.vercel.app/docs/components/location-input)

Here are some of the features that are in the pipeline. you can also suggest features by creating an [issue](https://github.com/SikandarJODD/form-builder/issues).

## Support

For support, you can raise an issue or contact me at [Twitter](https://x.com/Sikandar_Bhide).
You can sponsor me on [Github](https://github.com/sponsors/SikandarJODD)

## License

Published under the [MIT](https://github.com/SikandarJODD/form-builder/blob/master/LICENSE) license.
Built by [@sikandarjodd](https://github.com/SikandarJODD), [Aidan Bleser](https://github.com/ieedan), [Cliff Njoroge](https://github.com/cliffordkleinsr) and [community](https://github.com/SikandarJODD/form-builder/graphs/contributors) 💛
<br><br>
<a href="https://github.com/sikandarjodd/form-builder/graphs/contributors">
<img src="https://contrib.rocks/image?repo=SikandarJODD/form-builder" />
</a>

## Acknowledgements

- [Sveltekit](https://svelte.dev) - web development for the rest of us.
- [Superforms](https://superforms.rocks) - Superforms is a SvelteKit f.orm library that brings you a comprehensive solution for server and client form validation.
- [Zod](https://zod.dev) - A TypeScript-first schema declaration and validation library.
- [Valibot](https://valibot.dev) - A simple and powerful form validation library.
