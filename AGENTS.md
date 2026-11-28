# design system & ui design library

this repo is a template to hash out new design systems w an agent

design system is written to `design-system/`

ui libs are gen'd from the design system in `packages/`

templates for ui gen are in `templates/`

## tokens

tokens are [dtcg 2025.10](https://www.designtokens.org/tr/2025.10/) json in `design-system/tokens/`

- `system.resolver.json` — sets, modifiers (e.g. `theme`: light / dark) & their merge order
- `primitive.tokens.json` — raw scales: palette, space, radius, font, motion
- `semantic.tokens.json` — purpose-named tokens aliasing primitives; the light values
- `dark.tokens.json` — overrides for `theme: dark`, the default context

rules the resolver enforces:

- every token needs a `$type`, its own or a parent group's
- colors are `{ colorSpace, components, alpha? }` objects, not hex strings
- dimensions are `{ value, unit }` with `px` or `rem`; durations use `ms` or `s`
- alias with `"{group.token}"`; a later file replaces a token wholesale
- new token files must be listed in `system.resolver.json`

## icons

components name icons by role (`close`, `search`, `warning`), never by a set's own name

- `design-system/assets/icons.json` — `set`: an [iconify](https://icon-sets.iconify.design/) set, default `lucide`; `icons`: role → that set's icon name
- `design-system/assets/icons/<role>.svg` — a local svg; wins over the manifest for that role, & can add roles

to change sets: `bun add -d @iconify-json/<set>`, set `set`, remap the names. names differ between sets.

local svgs need a `viewBox` & should draw in `currentColor`

## preview

- `bun dev` — live preview at http://localhost:3000, re-renders on any save under `design-system/` or `templates/react/src/components/`
- `bun check` — validate tokens in every context, the icons & the components' contract; run after each edit, exits 1 w a list of errors

the page has three collapsible sections:

- **primitives** — cards, buttons, inputs, toast, lists, temporal, data; the react template's components w sample content
- **compositions** — form, dashboard, mobile; those components working together
- **details** — surfaces & every resolved icon, then every token, w a specimen picked by `$type`

files in `preview/`:

- `dtcg.ts` — the resolver (pure, no fs): parsed files → flat tokens w css values & vars
- `icons.ts` — the icon resolver: manifest + local svgs → `{ viewBox, body }` per role
- `check.ts` — `check()`: everything `bun check` validates. the generator runs it before writing
- `primitives.tsx`, `compositions.tsx` — sample content rendered w the components from `templates/react/`; no styles
- `components.css` — the preview's own demo layout & composition chrome. it is unlayered, so it beats the components' `@layer ui` whatever the specificity: select its own classes only
- `app.tsx`, `app.css` — the page itself; deliberately not built from the tokens

## react

`templates/react/` is the react library as a real package, minus what a design system decides. `bun gen:react` writes it to `packages/react/<name>/` (`name` from `system.resolver.json`, slugged) & builds it. it runs `check()` first: on any error it prints the list, exits 1 & writes nothing.

- `src/components/*.tsx` — the components, copied verbatim. relative imports end in `.js`, so the built package loads in plain node
- `src/components/*.css` — their styles, joined into the package's `styles.css` (`base.css` first). classes are `ui-*`, every rule sits in `@layer ui` & reads token vars only: token `a.b.c` is `--a-b-c`
- `emit.ts` — pure: resolved tokens & icons → the generated files (`tokens.css`, `styles.css`, `src/tokens.ts`, `src/icons.ts`, `src/index.ts`, `package.json`, `README.md`)
- `gen.ts` — the cli: check, emit, copy, build
- `package.json`, `tsconfig.json` — the package's own; gen sets the name

rules:

- a component never imports its css or anything generated: the preview renders it straight from the template, w live tokens & icons
- every element a component renders gets a `ui-` class; the reset in `base.css` keys on it
- each modifier becomes a `data-<modifier>="<context>"` attribute that re-declares the tokens it moves. two modifiers moving one token is a `resolver` error
- `packages/react/<name>/` is replaced whole on each run, & only if it holds the generator's `.generated` file. renaming the system leaves the old directory behind
- `dist/` is gitignored, here & for every generated library: after a clone, `bun gen:react` (or `bun run build` in the package) builds it

the stylesheets are the contract between tokens & components. renaming or removing a token one reads is a `contract` error (in `bun check`, `bun gen:react` & on the page): rename the var there too, or keep the token.

`ROLES` in the template's `Icon.tsx` lists the icon roles the components use; `DEMO_ROLES` in `preview/compositions.tsx`, the preview's own. one that resolves to no icon is a `contract` error too; a bad manifest entry or svg is an `icon` error.
