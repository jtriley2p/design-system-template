---
name: {{id}}
description: {{description}}
---

# {{name}}

build UI in {{name}} from the files beside this one.

- `tokens.json` — every token by name: `type`, `value` ([dtcg 2025.10](https://www.designtokens.org/tr/2025.10/)) in the default contexts, `contexts` where one differs, `alias`, `description`. a `null` value: no such token there
- `tokens.css` — the same as css vars: `a.b.c` is `--a-b-c`, a typography one a `font` shorthand plus `--a-b-c-letter-spacing`
- modifiers — {{modifiers}}
- `icons/<role>.svg` — {{icons}}. they draw in `currentColor`
- `fonts/` — {{fonts}}. `tokens.css` loads them by `@font-face` from beside it: copy both
- `specs/` — {{specs}}. read the ones the task touches

rules:

- every color, size, radius, shadow, font & duration is a token. prefer one that aliases another (`color.bg.canvas`) to the scale it aliases
- `component.<name>.<slot>` is that component's own (`component.card.header-bg`): build one w its slots
- web: copy `tokens.css` & read the vars. elsewhere: convert the values in `tokens.json`
- icons by role, only these
- a project depending on `{{react}}` (react) or `{{flutter}}` (flutter) has the components: use those
