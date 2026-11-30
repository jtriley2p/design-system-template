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
- `component.tokens.json` — `component.<name>.<slot>`: what one component reads beyond the semantic tokens (`component.card.header-bg`, `component.button.shadow`). the defaults are neutral
- `dark.tokens.json` — overrides for `theme: dark`, the default context; it can move a component token too

a new look is made here, not in `templates/`: override the `component.*` slots first. a look no token reaches is a new slot w a neutral default, read by both templates, never a literal in one.

- "none" is a value, not an absence, as a token needs one in every context: a shadow w no offset & `alpha: 0`, a color w `alpha: 0`, a `0px` width
- `color.bg.pattern`, `space.pattern.step`, `space.pattern.dot` — a dot grid over the canvas (`.ui-root`, `UiRoot` & the previews' frames): dots of radius `dot`, `step` apart. none while the color's alpha is `0`
- `component.button.hover-shift` — how far down a filled button sits while hovered (negative lifts it), & the other way while pressed
- `component.chart.round` — a number, as dtcg has no line cap type: `0` squares the charts' caps & joins, anything else rounds them

rules the resolver enforces:

- every token needs a `$type`, its own or a parent group's
- colors are `{ colorSpace, components, alpha? }` objects, not hex strings; `alpha` is in `0`–`1`
- dimensions are `{ value, unit }` with `px` or `rem`; durations use `ms` or `s`. a border's width, a shadow's blur & a duration (a transition's too, not its delay) can't be negative
- alias with `"{group.token}"`, or a `"$ref": "#/group/token/$value"` pointer, which takes the target's type the same way; a later file replaces a token wholesale
- two tokens can't share a css var: `space.1.5` & `space.1-5` are both `--space-1-5`, a `group` error
- new token files must be listed in `system.resolver.json`

## icons

components name icons by role (`close`, `search`, `warning`), never by a set's own name. a role is lowercase letters, digits & dashes (`arrow-left`): any other, in the manifest or as a local svg's name, is an `icon` error

- `design-system/assets/icons.json` — `set`: an [iconify](https://icon-sets.iconify.design/) set, default `lucide`; `icons`: role → that set's icon name
- `design-system/assets/icons/<role>.svg` — a local svg; wins over the manifest for that role, & can add roles

to change sets: `bun add -d @iconify-json/<set>`, set `set`, remap the names. names differ between sets.

local svgs need a `viewBox` & should draw in `currentColor`

## fonts

- `design-system/assets/fonts/<Family>[-<weight>|-<min>-<max>][-italic].<woff2|woff|ttf|otf>` — one face of a family. static: `Inter-700.woff2`, weight `100`–`900`, default `400`. variable: `Inter-100-900.woff2`, its weight axis's range in `1`–`1000`. other files (a license) are ignored
- name the family, exactly, in a `fontFamily` token: `["Inter", "system-ui", "sans-serif"]`
- `font` errors: a family no token names; a family mixing variable & static faces of one style; a typography token whose family has files but none of its weight

react gets an `@font-face` per face atop `tokens.css` (a variable one w its range: `font-weight: 100 900`), the files in the package's `fonts/`; the preview serves them at `/fonts/`.

flutter loads only `.ttf` & `.otf`: a face w neither is a `gen` error. the package bundles them in `fonts/` & its pubspec's `fonts:` (a variable face w/o a `weight:`: `fontWeight` moves its weight axis; never set `fontVariations`, an inherited one overrides a child's `fontWeight`), & the tokens name a bundled family `packages/<name>/<Family>` then `<Family>`. the flutter preview loads the second itself, from `preview/flutter/fonts/` (`make()` copies them there), in `main.dart`; a font's save restarts it

## preview

- `bun dev` — live preview at http://localhost:3000, re-renders on any save under `design-system/` or `templates/react/src/components/`
- `bun check` — validate tokens in every context, the icons, the fonts & the contract of both templates' components; run after each edit, exits 1 w a list of errors
- `bun dev:flutter` — the flutter template's widgets w the same samples, at http://localhost:3001 (`FLUTTER_PORT`); see [flutter](#flutter)

the page has three collapsible sections:

- **primitives** — cards, buttons, inputs, interactive, toast, lists, temporal, data; the react template's components w sample content
- **compositions** — form, dashboard, mobile; those components working together
- **details** — surfaces & every resolved icon, then every token, w a specimen picked by `$type`

files in `preview/`:

- `server.ts` — serves the page & pushes token files, stylesheets & resolved icons to it over sse on change; `.tsx` edits hot-reload through bun's bundler
- `files.ts` — repo paths & the readers for token json & stylesheets
- `dtcg.ts` — the resolver (pure, no fs): parsed files → flat tokens w css values & vars
- `icons.ts` — the icon resolver: manifest + local svgs → `{ viewBox, body }` per role
- `check.ts` — `check()`: everything `bun check` validates. the generator runs it before writing
- `primitives.tsx`, `compositions.tsx` — sample content rendered w the components from `templates/react/`; no styles
- `components.css` — the preview's own demo layout & composition chrome. it is unlayered, so it beats the components' `@layer ui` whatever the specificity: select its own classes only
- `index.html`, `app.tsx`, `app.css` — the page itself; deliberately not built from the tokens. it never imports from `packages/`
- `flutter.ts`, `flutter/` — the flutter preview: its dev server & the app it serves

## generators

`templates/<target>/` is a library as a real package, minus what a design system decides. `bun gen:<target>` writes it to `packages/<target>/<name>/` (`name` from `system.resolver.json`) & builds it (`--no-build` skips that). it runs `check()` first: on any error it prints the list, exits 1 & writes nothing.

`templates/shared.ts` holds what the generators share: the tokens each modifier moves (two modifiers moving one token is a `resolver` error), the guarded write & the build step.

- `bun set-name "Acme UI"` (`templates/set-name.ts`) sets `name` in `system.resolver.json`. it must start w a letter & not be a word `dart pub` reserves for a package (`class`, `type`, `of`); it lists packages left under the old name, w/o deleting them
- the template ships named `design system name`, the placeholder: generating refuses it w one `resolver` error until `name` in `system.resolver.json` is changed. the preview & `bun check` don't mind it
- `packages/<target>/<name>/` is replaced whole on each run, & only if it holds the generator's `.generated` file. renaming the system leaves the old directory behind
- a token or icon a template reads but the system doesn't resolve is a `contract` error, whichever generator runs: rename it in every template, or keep it

## react

`bun gen:react` writes `templates/react/` to `packages/react/<name>/` (`name` slugged: `acme-ui`) & builds it w `tsc`.

- `src/components/*.{ts,tsx}` — the components, copied verbatim. relative imports end in `.js`, so the built package loads in plain node
- `src/components/*.css` — their styles, joined into the package's `styles.css` (`base.css` first). classes are `ui-*`, every rule sits in `@layer ui` & reads token vars only: token `a.b.c` is `--a-b-c`
- `emit.ts` — pure: resolved tokens & icons → the generated files (`tokens.css`, `styles.css`, `src/tokens.ts`, `src/icons.ts`, `src/index.ts`, `package.json`, `tsconfig.json`, `README.md`, `.generated`)
- `gen.ts` — the cli: check, emit, copy, build
- `package.json`, `tsconfig.json` — the package's own; gen sets the name

rules:

- a component never imports its css or anything generated: the preview renders it straight from the template, w live tokens & icons
- every element a component renders gets a `ui-` class; the reset in `base.css` keys on it
- a typography var is a `font` shorthand, which has no letter-spacing: pair `font: var(--text-label)` w `letter-spacing: var(--text-label-letter-spacing)`, & a control's `font: inherit` w `letter-spacing: inherit`
- a border is read whole (`border: var(--border-strong)`), never as a width or `-1px` that assumes one. a number token css needs as a keyword is read in a `@container style(--a-b-c: 0)` query
- each modifier becomes a `data-<modifier>="<context>"` attribute that re-declares the tokens it moves. two modifiers w one attribute (`Theme A` & `theme-a`) is a `resolver` error, in `gen:react` & `gen:skills`
- `dist/` is gitignored, here & for every generated library: after a clone, `bun gen:react` (or `bun run build` in the package) builds it

the stylesheets are the contract between tokens & components. renaming or removing a token one reads, in a `var()` or a `style()` query, is a `contract` error (in `bun check`, `bun gen:react` & on the page): rename the var there too, or keep the token.

`ROLES` in the template's `Icon.tsx` lists the icon roles the components use; `DEMO_ROLES` in `preview/compositions.tsx`, the preview's own. one that resolves to no icon is a `contract` error too; a bad manifest entry or svg is an `icon` error.

## flutter

`bun gen:flutter` writes `templates/flutter/` to `packages/flutter/<name>/` (`name` in snake case: `acme_ui`), then runs `flutter pub get` & `flutter analyze` there. no `flutter` on the path is a `gen` error, after the files are written.

- `lib/src/components/*.dart` — the widgets, copied verbatim; `index.dart` exports them. all are `Ui*`, built on `package:flutter/widgets.dart` alone: no material
- `lib/ui.dart` — the barrel; the package gets it as `lib/<name>.dart`
- `emit.ts` — pure: resolved tokens & icons → the generated files (`lib/src/tokens.g.dart`, `lib/src/icons.g.dart`, the barrel, `pubspec.yaml`, `README.md`, `.generated`), & the contract check
- `color.ts` — pure: any dtcg color space → srgb. flutter has no oklch, so colors are converted when generated; one outside srgb gives up chroma until it fits
- `gen.ts` — the cli: check, emit, copy, analyze
- `pubspec.yaml`, `analysis_options.yaml` — the package's own; gen sets the name

what a token becomes: `a.b.c` is the field `aBC` of `UiTokens` (`color.bg.canvas` → `colorBgCanvas`), typed by its `$type`:

- color → `Color`; dimension → `double` in logical pixels (1rem is 16); number → `double`
- duration → `Duration`; cubicBezier → `Cubic`; transition → `UiTransition`
- fontWeight → `FontWeight`; fontFamily → `List<String>`, css generics dropped (`monospace` becomes the platforms' own); typography → `TextStyle`
- border → `BorderSide`; shadow → `List<BoxShadow>`; gradient → `LinearGradient`; strokeStyle → `String`

what has no flutter form is a `gen` error on that token: a border that isn't `solid`, an `inset` shadow, two tokens w one field name (`space.1.5` & `space.15`), a name that is a dart keyword, a token some context of a modifier lacks. the same goes for icon roles, modifiers & contexts; two modifiers w one dart name (`Theme` & `theme`) is a `resolver` error.

rules:

- a widget reads tokens off a local always named `ui`: `final ui = Ui.of(context);` then `ui.colorBgCanvas`. the contract check keys on `ui.<field>` & `UiIcons.<role>`, so one that resolves to nothing is a `contract` error before it is an analyzer one
- the template keeps its own gitignored copy of `tokens.g.dart` & `icons.g.dart`, rewritten by `bun gen:flutter` & `bun dev:flutter`: w/o it the widgets don't compile. after a clone, run either once
- each modifier becomes an enum & a parameter of `Ui`: `Ui(theme: UiTheme.light, child: …)` moves that modifier's tokens for everything inside & nests anywhere. `Ui(tokens:)` replaces them outright; `UiTokens.modifiers`, `defaults` & `within(modifier, context)` do the same by name
- a widget in a route or overlay of its own keeps the tokens w `InheritedTheme.captureAll`
- a dimension can be negative & flutter asserts on a negative width or padding: `math.max(0.0, …)` it there
- widgets size the flutter way: tight constraints win. `UiStack`, `UiGrid`, the calendars & `UiTable` need a bounded width; a fixed-width one (`UiCard`, `UiToast`) fills a tight one
- `dart format` (160 columns, from `analysis_options.yaml`) & `flutter analyze` w no issues, infos included

the preview is `preview/flutter/`, a flutter web app that depends on the template by path & never on `packages/`:

- `lib/main.dart` — the page: a button per modifier context, then every sample in a frame
- `lib/primitives.dart`, `lib/compositions.dart` — the same samples as the react preview's `.tsx` files. keep the two in step
- `test/smoke_test.dart` — `bun test:flutter`: the whole page lays out & paints in every context of every modifier, wide & narrow, & a few controls respond. the test font is wider than any real one, so a sample that only just fits fails here
- `test/timegrid_test.dart` — `UiTimeGrid` cuts an event to `[from, to]` & doesn't build one outside it
- `bun dev:flutter` (`preview/flutter.ts`) runs `flutter run -d web-server` & hot-reloads it on a save under `design-system/`, the template's `lib/` or the preview's. while `bun check` has errors it prints them & keeps the last good tokens

## skills

`bun gen:skills` writes an agent skill to `packages/skills/<name>/` (`name` slugged: `acme-ui`). no build step.

- `SKILL.md` — the skill's entry, filled from `templates/skills/SKILL.md`: each `{{key}}` from the system. a line whose keys are all empty is dropped; an unknown key is a `gen` error
- `tokens.json` — token name → `type`, `value` (resolved dtcg) at the defaults, `contexts` that change it, `alias`, `description`; one per line. a token only some contexts have is listed too, its value `null` where it is absent
- `tokens.css` — react's under the skill's own header, w its `@font-face`s pointing at `fonts/`
- `icons/<role>.svg`, `fonts/` (the whole dir, licenses too), `specs/` (`design-system/specs/`, if any)
- the skill's `description` names the system, adds the resolver's own `description`, if set, & says what it bundles: fonts only if there are any
- `emit.ts` — pure: resolved tokens & icons → the files. `gen.ts` — the cli: check, emit, copy

keep `SKILL.md` very short: what each file holds & a few rules. the data is in the files
