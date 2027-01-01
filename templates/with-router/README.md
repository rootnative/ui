# Root Native Quickstart

A ready-to-use Expo project with [Root Native UI](https://github.com/rootnative/ui) and Expo Router pre-configured.

## Getting Started

1. If you skipped the install in `npx rootnative create --template with-router`, or copied this template by hand, install the dependencies. For example, run `npm install`.
2. Start the app:

   ```bash
   npx expo start
   ```

3. Press `i` for iOS, `a` for Android, or `w` for web.

## What's Included

- Expo SDK 58 with Expo Router
- `@rootnative/core` — Theme system
- `@rootnative/material3` — Material Design 3 components (Button, Card, Typography, and more) and themes
- ThemeProvider already wired up in the root layout
- The web target runs on [`@rootnative/web`](https://rootnative.org/web/). To use `react-native-web`, follow the comment in `metro.config.js`
- Example home screen using Typography and Card

## Project Structure

```
app/
├── _layout.tsx       # Root layout with ThemeProvider
└── index.tsx         # Home screen with example components
assets/               # App icons and splash screen
app.json              # Expo config
metro.config.js       # Runs the web target on @rootnative/web
package.json
tsconfig.json
theme.d.ts            # The theme type that useTheme() returns
CLAUDE.md             # Points AI agents at the Root Native LLM docs
```

## Learn More

- [Quick Start Guide](https://rootnative.org/ui/quick-start/)
- [Root Native Docs](https://rootnative.org/ui/)
- [Component API Reference](https://rootnative.org/ui/llms-full.txt)
- [GitHub](https://github.com/rootnative/ui)
