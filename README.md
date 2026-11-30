# Design System Template

A design system template that generates UI libraries automatically.

![Preview Dashboard](assets/preview.webp)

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

```sh
# 1. pitch the aesthetics to an agent

# 2. view the system
bun dev

# 3. name the system
bun set-name your_design_system

# 4. gen an agent skill
bun gen:skills

# 5. gen a react library
bun gen:react

# 6. OPTIONAL: gen a flutter library
bun gen:flutter
```

### Structure

The [AGENTS.md](./AGENTS.md) shows the agent which files to edit.

High level: 

```sh
.
├── # -- snip
├── design-system/      # AGENT EDITS THIS: design system
├── packages/           # where generated packages go
├── preview/            # browser-based preview
├── templates/          # where packages are generated from
└── # -- snip
```

---

### Consuming the React Library

To consume the library, the two best ways would be to either publish it to a remote registry or to
"pack" it in a local directory for adding to new projects.

#### Option 1: Local Package

```sh
# run from this directory
(cd packages/react/your_design_system && bun pm pack --destination ~/.pkgs)

# puts it at ~/.pkgs/your_design_system-semver.tgz

# run from the consuming project
bun add ~/.pkgs/your_design_system-semver.tgz
```

#### Option 2: Publish Package

```sh
# dry run
(cd packages/react/acme-ui && bun publish --dry-run)

# run it for real
(cd packages/react/acme-ui && bun publish)
```

---

### Consuming the Flutter Library

To consume the library, the simplest two ways would be to either use a direct path to the library
or a git remote.

#### Option 1: Direct Path

Update the `pubspec.yaml` of the consuming application to include the following:

```yaml
# -- snip --

dependencies:
  acme_ui:
    path: path_to_design_system_repo/packages/flutter/acme_ui

# -- snip --
```

#### Option 2: Git Remote

Update the `pubspec.yaml` of the consuming application to include the following: 

```yaml
# -- snip --

dependencies:
  acme_ui:
    git:
      url: https://github.com/owner/your_design_system
      path: packages/flutter/acme_ui
      ref: main   # or a tag like v1.0.0

# -- snip --
```

---

### Consuming the Agent Skill

The skill contains the tokens, icons & fonts, with a short `SKILL.md` on how to use them.

To use it, copy (or symlink) the directory into your agent's skills directory.

```sh
cp -r packages/skills/ agent_skills_directory/your_design_system
```

## Notable Details

Names are load-bearing. Name it first & change it rarely. Changing the name means changing generated
library directories.

Custom icons can be plugged! We use [lucide](https://lucide.dev) icons by default.

- [`design-system/assets/icons/`](./design-system/assets/icons/) holds the SVG's
- [`design-system/assets/icons.json`](./design-system/assets/icons.json) holds the manifest.

Custom fonts can be plugged as well! Fonts go here: `design-system/assets/fonts/`
