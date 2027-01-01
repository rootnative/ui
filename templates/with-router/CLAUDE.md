# CLAUDE.md

This project uses [Root Native UI](https://rootnative.org/ui/) (`@rootnative/*`) — Material Design 3 components for React Native, on a design-system agnostic theme engine — and [Expo Router](https://docs.expo.dev/router/introduction/) for file-based navigation (screens live in `app/`).

## Root Native UI docs for AI agents

Read these before writing code that uses Root Native components:

- `node_modules/@rootnative/material3/llms.txt` — all component props for the exact installed version (works offline)
- `node_modules/@rootnative/core/llms.txt` — theme system API (`ThemeProvider`, `useTheme`, `defineTheme`)
- https://rootnative.org/ui/llms.txt — hosted overview (latest release)
- https://rootnative.org/ui/llms-full.txt — hosted complete API reference (latest release)

Prefer the `node_modules` copies — they match the installed version exactly.

After an update of the `@rootnative/*` packages, run `npx rootnative@latest doctor --fix`, and then the type check of the project. `doctor` lists each change that is left, with the file, the line and the code to write.
