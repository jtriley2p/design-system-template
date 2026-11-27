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

- `bun dev` — live preview at http://localhost:3000, re-renders on any save under `design-system/`
- `bun check` — validate tokens in every context & the icons; run after each edit, exits 1 w a list of errors

the page has three collapsible sections:

- **primitives** — cards, buttons, inputs, toast, lists, temporal, data; styled only from the tokens
- **compositions** — form, dashboard, mobile; styled only from the tokens
- **details** — surfaces & every resolved icon, then every token, w a specimen picked by `$type`

files in `preview/`:

- `dtcg.ts` — the resolver (pure, no fs): parsed files → flat tokens w css values & vars
- `icons.ts` — the icon resolver: manifest + local svgs → `{ viewBox, body }` per role
- `components.css` — all component styling. reads token vars only: token `a.b.c` is `--a-b-c`
- `primitives.tsx`, `compositions.tsx`, `charts.tsx` — markup w sample content, no styles
- `app.tsx`, `app.css` — the page itself; deliberately not built from the tokens

`components.css` is the contract between tokens & components. renaming or removing a token it reads is a `contract` error (in `bun check` & on the page): rename the var there too, or keep the token.

`ICONS` in `primitives.tsx` lists the roles the components use. one that resolves to no icon is a `contract` error too; a bad manifest entry or svg is an `icon` error.
