# `<template>` design system

A design system template that generates UI libraries automatically.

## Prerequisites

- [bun](https://bun.com/) for the core loop & react library generation.
- **Optional**: [flutter](https://docs.flutter.dev/) only for Flutter support.

> Note: Flutter is painful to set up. It's nice for Android & iOS, but there are no good solutions
> to mobile dev.

Run:

```sh
bun install
```

## Usage

The [AGENTS.md](./AGENTS.md) file holds context on how to use this library.

In short:

- User runs `bun dev`. This shows the preview on `http://localhost:3000`.
- User & Agent hash out the design system.
  - User prompts
  - Agent writes `design-system/`
- Once ready, user runs `bun gen:react`

```mermaid
---
config:
    theme: dark
---
sequenceDiagram
    actor U as User
    participant A as Agent
    participant T as Shell

    U->>T: bun dev
    Note right of T: Preview @ localhost:3000

    loop design phase
        U->>A: 
        A->>U: 
        A->>T: write to design-system/
    end

    U->>T: bun gen:react
    Note right of T: packages/react/<design_system>/
    U->>T: bun gen:flutter
    Note right of T: packages/flutter/<design_system>/
    U->>T: bun gen:skills
    Note right of T: packages/skills/<design_system>/
```

Start the development server:

```sh
bun dev      # http://localhost:3000
```

Open `http://localhost:3000` and talk through design details with your coding agent of choice.

> Note: **You have to give it a name before generating the libraries!**

```sh
bun set-name "Acme UI"
```

### React Library Generation

Once ready, the following generates a React (`.tsx`) library which can be imported as a package to
other projects.

```sh
bun gen:react

# packages/react/<your_design_system>/
```

To consume the library, the two best ways would be to either publish it to a remote registry or to
"pack" it in a local directory for adding to new projects.

> Note: We'll use `acme-ui` as the UI library name for these examples.

#### Option 1: Local Package

First, decide what package directory to use.

> Note: We'll use `~/.pkgs/` as the packages' directories for this example.


To make the library accessible to other projects on the machine:

> Note: Run this from **this** directory.

```sh
(cd packages/react/acme-ui && bun pm pack --destination ~/.pkgs)

# puts it at ~/.pkgs/acme-ui-<semver>.tgz
```

Then to use the library in another project:

> Note: Run this from the directory of the **project which consumes the library**.

```sh
bun add ~/.pkgs/acme-ui-0.0.0.tgz

# where 0.0.0 is the semver number, it may vary!!
```

#### Option 2: Publish Package

```sh
# dry run
(cd packages/react/acme-ui && bun publish --dry-run)

# run it for real
(cd packages/react/acme-ui && bun publish)
```

### Flutter Library Generation

If you use Flutter, the following generates a Dart/Flutter library with the design system:

```sh
bun gen:flutter

# packages/flutter/<your_design_system>/
```

To consume the library, the simplest two ways would be to either use a direct path to the library
or a git remote.

#### Option 1: Direct Path

Update the `pubspec.yaml` of the consuming application to include the following:

> Note: `$PATH_TO_THIS_REPO` refers to **this** design template's directory.

```yaml
# -- snip --

dependencies:
  acme_ui:
    path: $PATH_TO_THIS_REPO/packages/flutter/acme_ui

# -- snip --
```

#### Option 2: Git Remote

Update the `pubspec.yaml` of the consuming application to include the following: 

```yaml
# -- snip --

dependencies:
  acme_ui:
    git:
      url: https://github.com/$OWNER/$REPO
      path: packages/flutter/acme_ui
      ref: main   # or a tag like v1.0.0

# -- snip --
```

### Agent Skill Generation

The following generates an agent skill: the tokens, icons & fonts, with a short `SKILL.md` on how to
use them.

```sh
bun gen:skills

# packages/skills/<your_design_system>/
```

To use it, copy (or symlink) the directory into your agent's skills directory, e.g.
`~/.claude/skills/acme-ui/`.

## Notable Details

Names are load-bearing. Name it first & change it rarely. Changing the name means changing generated
library directories.

Custom icons can be plugged! We use [lucide](https://lucide.dev) icons by default.

- [`design-system/assets/icons/`](./design-system/assets/icons/) holds the SVG's
- [`design-system/assets/icons.json`](./design-system/assets/icons.json) holds the manifest.

Custom fonts go in `design-system/assets/fonts/`, named `<Family>[-<weight>][-italic].<ext>` (`Inter-700.woff2`),
or `<Family>-<min>-<max>[-italic].<ext>` for a variable font (`Inter-100-900.woff2`),
& are named by a `fontFamily` token. Both generated libraries bundle them; Flutter needs a `.ttf` or `.otf` of each face.
