# design system & ui library template

- `design-system/` — tokens, icons, fonts, specs
- `templates/` — target library templates (`react`, `flutter`, `skills`)
- `preview/` — live previews (render directly from `templates/`, never `packages/`)
- `packages/` — generated outputs (`packages/<target>/<name>/`)

## commands

- `bun check` — validate tokens, icons, fonts & template contracts (run after edits)
- `bun dev` / `bun dev:flutter` — live previews at `:3000` / `:3001` (`FLUTTER_PORT`)
- `bun test:flutter` — layout/smoke tests across all modifier contexts (wide & narrow)
- `bun set-name "Acme UI"` — set `name` in `system.resolver.json` (required before `gen:*`; starts w a letter, not a Dart reserved word)
- `bun gen:{react,flutter,skills}` — validate, emit & build (`--no-build` skips build); only overwrites dirs containing `.generated`

## tokens

[DTCG 2025.10](https://www.designtokens.org/tr/2025.10/) JSON in `design-system/tokens/`: `system.resolver.json` (sets, modifiers, merge order), `primitive.tokens.json`, `semantic.tokens.json` (light), `component.tokens.json` (`component.<name>.<slot>`), `dark.tokens.json` (default context).

- style changes belong here, never as literals in `templates/` — override `component.*` slots first, or add a new slot w a neutral default & read it in both templates
- "none" is a value (`alpha: 0`, `0px`), never an absence; two modifiers can't move the same token
- every token needs `$type` (own or parent group); colors are `{ colorSpace, components, alpha? }` (no hex); dimensions use `px`/`rem`, durations `ms`/`s`; no negative border width, shadow blur, or duration (delay ok)
- alias w `"{group.token}"` or `"$ref": "#/group/token/$value"`; no colliding CSS vars (`space.1.5` vs `space.1-5`); list new token files in `system.resolver.json`
- notable slots: `color.bg.pattern` + `space.pattern.{step,dot}` (canvas dot grid; off when `alpha: 0`), `component.button.hover-shift` (negative lifts on hover), `component.chart.round` (`0` = square caps/joins, else round)

## icons & fonts

- icons use roles (`[a-z0-9-]+`): `design-system/assets/icons.json` (Iconify set, default `lucide`; swap via `bun add -d @iconify-json/<set>` & remap) & `design-system/assets/icons/<role>.svg` (overrides manifest; needs `viewBox` & `currentColor`)
- fonts live in `design-system/assets/fonts/<Family>[-<weight>|-<min>-<max>][-italic].<woff2|woff|ttf|otf>` (weights `100`–`900` static, `1`–`1000` variable; no mixing static & variable per style) & must match a `fontFamily` token exactly
- Flutter only loads `.ttf`/`.otf`; never set `fontVariations` on variable faces (an inherited one overrides child `fontWeight`)

## templates & contracts

renaming/removing any token or icon role a template reads is a `contract` error — update all templates or keep it.

### react (`templates/react/`)

- emits `packages/react/<slug>/`, built w `tsc` (`dist/` gitignored); modifiers become `data-<modifier>="<context>"` attrs
- components (`src/components/*.{ts,tsx}`) never import CSS or generated files; relative imports end in `.js`; every rendered element gets a `ui-` class
- styles (`src/components/*.css`) live in `@layer ui` reading only `--token-vars`; `preview/components.css` is unlayered, so select only its own classes
- pair `font: var(--text-*)` w `letter-spacing: var(--text-*-letter-spacing)` (and `font: inherit` w `letter-spacing: inherit`); read borders whole (`border: var(--border-*)`); read number-as-keyword tokens via `@container style(--a-b-c: 0)`
- icon role contracts: `ROLES` in `Icon.tsx`, `DEMO_ROLES` in `preview/compositions.tsx`

### flutter (`templates/flutter/`)

- emits `packages/flutter/<snake_name>/`; pure `package:flutter/widgets.dart` (no Material); `Ui*` widgets; modifiers become enums + `Ui(...)` params
- always bind `final ui = Ui.of(context);` & read `ui.<camelCase>` + `UiIcons.<role>` (the contract checker keys on these)
- `templates/flutter/` keeps gitignored `tokens.g.dart` & `icons.g.dart` — run `bun gen:flutter` or `bun dev:flutter` once after cloning
- unsupported in Flutter: non-`solid` borders, `inset` shadows, Dart keyword names, camelCase collisions (`space.1.5` vs `space.15`), or tokens missing in some modifier context
- tight constraints win; clamp potentially negative dimensions w `math.max(0.0, ...)`; keep tokens across routes/overlays w `InheritedTheme.captureAll`
- keep `preview/flutter/lib/{primitives,compositions}.dart` in step w `preview/{primitives,compositions}.tsx`; run `dart format` (160 cols), `flutter analyze` (zero issues, infos included) & `bun test:flutter`

### skills (`templates/skills/`)

- `bun gen:skills` emits `packages/skills/<slug>/` (`SKILL.md` via `{{key}}` template, `tokens.json`, `tokens.css`, `icons/`, `fonts/`, `specs/`); keep `SKILL.md` very short — the data lives in the files
