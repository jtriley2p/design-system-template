# ui system template

fork it, then design a system w your coding agent while watching it take shape.

```sh
bun install
bun dev      # http://localhost:3000
```

keep the page open & ask your agent for changes ("warmer neutrals", "tighter type scale", "add a high-contrast theme"). it edits the [dtcg](https://www.designtokens.org/tr/2025.10/) tokens in `design-system/tokens/`; the page updates on save.

the page shows sample primitives & compositions built from the tokens, then every token in detail, flashing the ones that changed.

icons default to [lucide](https://lucide.dev); swap the set in `design-system/assets/icons.json` or drop your own svgs in `design-system/assets/icons/`.

`bun gen:react` turns the system into a react library in `packages/react/<name>/`: typed tokens, icons & the same components the page renders.

`bun check` validates the tokens & icons. see `AGENTS.md` for the layout.
