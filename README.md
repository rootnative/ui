<p align="center">
  <a href="https://rootnative.org/ui/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/brand/rootnative-mark-dark.svg" />
      <img src="assets/brand/rootnative-mark.png" alt="Root Native UI logo" width="112" height="112" />
    </picture>
  </a>
</p>

<h1 align="center">Root Native UI</h1>

<p align="center">
  React Native components in your design. They run in Expo Go, on iOS, Android, and the web.<br />
  Material Design 3 is the default look, not the only one. Change the theme, one component, or its source code at any time.
</p>

<p align="center">
  <a href="https://github.com/rootnative/ui/actions/workflows/ci.yml"><img src="https://github.com/rootnative/ui/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" /></a>
  <a href="https://github.com/rootnative/ui/actions/workflows/deploy-web.yml"><img src="https://github.com/rootnative/ui/actions/workflows/deploy-web.yml/badge.svg?branch=main" alt="Docs and demo deploy status" /></a>
  <a href="https://github.com/rootnative/ui/actions/workflows/compat.yml"><img src="https://github.com/rootnative/ui/actions/workflows/compat.yml/badge.svg?branch=main" alt="Expo SDK compatibility status" /></a>
  <a href="https://www.npmjs.com/package/@rootnative/components"><img src="https://img.shields.io/npm/v/@rootnative/components?label=npm&logo=npm&color=2563EB" alt="npm version of @rootnative/components" /></a>
  <img src="https://img.shields.io/badge/Expo_SDK-57_%7C_58_%7C_59-000020?logo=expo&logoColor=white" alt="Expo SDK 57, 58 and 59" />
  <img src="https://img.shields.io/badge/React_Native-0.88-20232A?logo=react&logoColor=61DAFB" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/platforms-iOS_%7C_Android_%7C_Web-2563EB" alt="Platforms: iOS, Android, and web" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2563EB" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://rootnative.org/ui/demo/"><b>Open the live demo</b></a>
  ·
  <a href="#-try-it">Try it on a phone</a>
  ·
  <a href="#-quick-start">Quick start</a>
  ·
  <a href="https://rootnative.org/ui/">Documentation</a>
  ·
  <a href="https://rootnative.org/ui/llms-full.txt">LLM docs</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/docs/screenshots/web-home-dark.jpg" />
    <img src="assets/docs/screenshots/web-home-light.jpg" alt="The home page of the live demo in a browser, with the component count, the search field, the category chips, and the first component cards" width="100%" />
  </picture>
</p>

## ✨ Features

| Feature | What it does |
| --- | --- |
| **More than 35 components** | Buttons, cards, chips, dialogs, menus, sheets, tabs, text fields, sliders, and navigation bars, rails, and drawers. Each one has its own subpath export. |
| **Design-system agnostic theme** | The components read the Material Design 3 roles. Give those roles your own values, add your own tokens beside them, or define a theme type for your own components. |
| **A theme from one colour** | `createMaterialTheme('#006A6A')` makes a full Material light and dark theme from one seed colour. |
| **Light and dark** | Give `ThemeProvider` a light and a dark theme. It follows the system, and `useThemeMode()` lets the user choose. |
| **Expressive motion** | Spring transitions and a shape morph on press come from the Material 3 Expressive motion tokens. Each animation obeys the reduced-motion setting. |
| **Responsive layouts** | `useBreakpoint` and `useBreakpointValue` change a layout with the window width. The navigation bar, rail, and drawer cover each screen size. |
| **Any icon set** | One `iconResolver` prop renders each string icon name. Use MaterialDesignIcons, Lucide, Phosphor, SF Symbols, or your own SVGs. |
| **Accessible** | Each component sets its role, its label, and its state. On the web, dialogs, menus, and sheets keep the keyboard focus inside. |
| **Right to left** | Layouts mirror for right-to-left languages, on native and on the web. |
| **Ready for search engines** | [`@rootnative/seo`](https://rootnative.org/web/seo/why/) writes the head tags, the JSON-LD, the sitemap, and the robots file of a static web export. |
| **Your own copy** | `npx rootnative add button` copies the source of a component into your project, with your import aliases. |
| **Docs for AI agents** | Each package ships an `llms.txt` file with the exact API of its version. |

## 📱 Try it

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/docs/screenshots/phone-button-dark.jpg" />
    <img src="assets/docs/screenshots/phone-button-light.jpg" alt="The Button page of the demo at phone width: filled, elevated, tonal, outlined, and text buttons, disabled and loading" width="30%" />
  </picture>
  &nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/docs/screenshots/phone-chip-dark.jpg" />
    <img src="assets/docs/screenshots/phone-chip-light.jpg" alt="The Chip page of the demo at phone width: assist, filter, input, and suggestion chips" width="30%" />
  </picture>
  &nbsp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/docs/screenshots/phone-navigation-bar-dark.jpg" />
    <img src="assets/docs/screenshots/phone-navigation-bar-light.jpg" alt="The NavigationBar page of the demo at phone width, with four destinations and the active indicator" width="30%" />
  </picture>
</p>

<table>
  <tr>
    <th width="50%">On a phone</th>
    <th width="50%">In a browser</th>
  </tr>
  <tr>
    <td align="center">
      <img src="https://qr.expo.dev/eas-update?projectId=e13d4a03-0fe8-4f7f-97bb-5092bec13c51&runtimeVersion=0.0.0&channel=main" alt="QR code that opens the demo app in Expo Go" width="180" />
      <br />
      Scan with <b>Expo Go</b> on Android,<br />or with the <b>Camera</b> app on iOS.
    </td>
    <td align="center">
      <a href="https://rootnative.org/ui/demo/"><b>rootnative.org/ui/demo</b></a>
      <br /><br />
      Each component has its own page.<br />
      You don't need an install or an account.
    </td>
  </tr>
</table>

The QR code always serves the newest update from `main`. You don't need this
repository or a development server. The demo runs on Expo Go for SDK 58. Update
Expo Go if it reports a version mismatch.

<details>
<summary>The code does not scan?</summary>

<br />

Open this link on the phone:

```
exp://u.expo.dev/e13d4a03-0fe8-4f7f-97bb-5092bec13c51?runtime-version=0.0.0&channel-name=main
```

</details>

> [!TIP]
> The top bar of the demo switches between light and dark, and between
> left-to-right and right-to-left.

## 🚀 Quick start

Make a new app with the CLI:

```bash
npx rootnative create my-app
cd my-app
npx expo start
```

The CLI asks for the template, the display name, and the package manager. The
new app has `ThemeProvider` set up and a home screen to start from.

### Add it to an existing app

```bash
npm install @rootnative/core @rootnative/components
npx expo install react-native-safe-area-context react-native-svg react-native-reanimated react-native-worklets
npx expo install @react-native-vector-icons/material-design-icons expo-font   # optional: MaterialDesignIcons
```

npm and pnpm install the required peers, `@rootnative/inertia` among them.
`npx expo install` picks the versions that match your Expo SDK. Yarn 1 installs
no peers, so add each package in the
[installation guide](https://rootnative.org/ui/installation/) by hand.

The library also works on bare React Native, with no Expo. Install the same
packages with your package manager, and leave out `expo-font`. The
installation guide has the steps.

Wrap your app in `ThemeProvider`. With Expo Router, that's the root layout,
`src/app/_layout.tsx` in a new app:

```tsx
import { mdiResolver } from '@rootnative/components/mdi'
import { ThemeProvider, darkTheme, lightTheme } from '@rootnative/core'
import { Stack } from 'expo-router'

export default function RootLayout() {
  return (
    <ThemeProvider
      theme={{ light: lightTheme, dark: darkTheme }}
      iconResolver={mdiResolver}
    >
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  )
}
```

Without Expo Router, wrap your `App` component the same way.

Then use the components on a screen, for example `src/app/index.tsx`:

```tsx
import { Box, Button, Typography } from '@rootnative/components'
import { useTheme } from '@rootnative/core'

export default function HomeScreen() {
  const theme = useTheme()

  return (
    <Box
      flex={1}
      align="center"
      justify="center"
      gap="md"
      bg={theme.colors.surface}
    >
      <Typography variant="headlineSmall">Hello</Typography>
      <Button variant="filled" leadingIcon="check">
        Save
      </Button>
    </Box>
  )
}
```

The screen centres its content, so nothing sits under the status bar. `bg`
gives it the surface colour of the theme, in light and in dark mode.

> [!IMPORTANT]
> The current versions support Expo SDK 57, 58 and 59. See [Expo SDK compatibility](#-expo-sdk-compatibility).

> [!TIP]
> Import from a subpath, such as `@rootnative/components/button`. Then the
> bundle loads only the components you use, and you need only their peers.

## 🧭 How it works

```mermaid
flowchart LR
  subgraph app ["Your app: iOS, Android, web"]
    direction LR
    provider["ThemeProvider"] --> components["Components<br/>read useTheme()"]
  end
  tokens[("Theme tokens<br/>Material Design 3 or your own")] --> provider
  icons["Icon resolver<br/>MDI, Lucide, Phosphor, or yours"] --> provider
  components -->|every animation| inertia["@rootnative/inertia<br/>on Reanimated"]
  cli["rootnative CLI"] -.->|copies the source| components
```

- **One theme contract.** Each component reads its colours, type, shape,
  spacing, elevation, and motion from `useTheme()`. A new design system is a
  new theme object, not a fork of the components.
- **One motion layer.** No component imports Reanimated directly. Each
  animation goes through [`@rootnative/inertia`](https://www.npmjs.com/package/@rootnative/inertia),
  so the reduced-motion setting applies everywhere.
- **Two ways to use a component.** Import it from npm, or copy its source into
  your project with `npx rootnative add` and change it as you like.

Read more in the [theming guide](https://rootnative.org/ui/theming/) and
the [motion guide](https://rootnative.org/ui/motion/).

## 📦 Packages

| Package | Install size | What it holds |
| --- | --- | --- |
| [`@rootnative/core`](packages/core) | ![install size](https://packagephobia.com/badge?p=@rootnative/core) | The theme engine and its contracts, the Material Design 3 themes, `ThemeProvider`, `useTheme`, and the responsive hooks. |
| [`@rootnative/components`](packages/components) | ![install size](https://packagephobia.com/badge?p=@rootnative/components) | The components, with one subpath export each. |
| [`@rootnative/icons`](packages/icons) | ![install size](https://packagephobia.com/badge?p=@rootnative/icons) | Icon resolvers for Lucide, Phosphor, and `@react-native-vector-icons/*`, with helpers for MaterialDesignIcons names. |
| [`@rootnative/cli`](packages/cli) | ![install size](https://packagephobia.com/badge?p=@rootnative/cli) | The `rootnative` CLI. It makes a new app, or copies components into an app. |
| [`rootnative`](packages/rootnative) | — | A short name for `@rootnative/cli`, so `npx rootnative` works. |

## 📅 Expo SDK compatibility

| Expo SDK | React Native | Root Native UI |
| --- | --- | --- |
| 59 | 0.89 | `0.1.2` and later |
| 58 | 0.88 | `0.0.1` and later |
| 57 | 0.86 | `0.1.3` and later |

A new Expo SDK adds a row. The library keeps an SDK for as long as it can. A
bare React Native app with no Expo works on the same React Native versions.
An Expo SDK 57 app needs `@rootnative/inertia` `0.1.3` or later, and runs on
`react-native-web` on the web. See
[Installation](https://rootnative.org/ui/installation/#supported-runtime).

A breaking release starts a new line, such as `0.2.x` after `0.1.x`. When a
new line drops an Expo SDK, the row of that SDK names the older line. The row
also gives its install command, such as
`npm install @rootnative/core@~0.1.0 @rootnative/components@~0.1.0`. That line
still gets fixes for crashes, security problems, and problems that you report.
`rootnative upgrade` keeps a project in its line.

## 🤖 Docs for AI agents

Each published package ships an [llms.txt](https://llmstxt.org/) file with the
exact API of its version, for example
`node_modules/@rootnative/components/llms.txt`. The docs site serves
[llms.txt](https://rootnative.org/ui/llms.txt), an overview, and
[llms-full.txt](https://rootnative.org/ui/llms-full.txt), the full API
reference. The [For AI agents](https://rootnative.org/ui/llms/) page has a
`CLAUDE.md` snippet to copy. An app from `rootnative create` already has it.

## 📚 Documentation

| Page | Read it to |
| --- | --- |
| [Introduction](https://rootnative.org/ui/introduction/) | See each component and what the library covers |
| [Installation](https://rootnative.org/ui/installation/) | Add the packages and their peers to an app, and set up `ThemeProvider` |
| [Quick start](https://rootnative.org/ui/quick-start/) | Make a new app with the CLI, and choose a template |
| [Theming](https://rootnative.org/ui/theming/) | Change the tokens, make a theme from one colour, or define your own design system |
| [Motion](https://rootnative.org/ui/motion/) | Learn the spring tokens and how the components animate |
| [Icons](https://rootnative.org/ui/icons/) | Use MaterialDesignIcons, Lucide, Phosphor, SF Symbols, or your own SVGs |
| [Fonts](https://rootnative.org/ui/fonts/) | Load your own fonts and use them in a theme |
| [Responsive](https://rootnative.org/ui/responsive/) | Change a layout with the window width |
| [Accessibility](https://rootnative.org/ui/accessibility/) | Learn the roles, the labels, and what is different on the web |
| [Web without Expo](https://rootnative.org/ui/web-without-expo/) | Use the library with Vite, webpack, or Electron |
| [SEO](https://rootnative.org/web/seo/why/) | Make a web export that a search engine can read |
| [CLI](https://rootnative.org/ui/cli/) | Learn each command of the `rootnative` CLI |
| [API stability](https://rootnative.org/ui/api-stability/) | Learn which exports semver covers |

## 🧰 Tech stack

| Layer | Technology |
| --- | --- |
| Runtime | React 19.2 or 19.3, React Native 0.86, 0.88 or 0.89, Expo SDK 57, 58 or 59 |
| Motion | `@rootnative/inertia` on Reanimated 4.7 and Worklets 0.13 |
| Language | TypeScript 5, strict mode |
| Build | tsup for the packages, Turborepo for the tasks |
| Package manager | pnpm 10, with the workspace protocol |
| Tests | Jest 29 and `@testing-library/react-native`, Vitest for the CLI |
| Docs | Docusaurus 3 |
| Delivery | GitHub Actions, GitHub Pages, EAS Update, and npm |

## 🔧 Development

You need Node.js 24 (the version in `.nvmrc`) and pnpm 10.

```bash
git clone https://github.com/rootnative/ui.git
cd ui
pnpm install
```

| Command | What it does |
| --- | --- |
| `pnpm run build` | Builds each package with Turborepo |
| `pnpm run check` | Runs the lint and the type check |
| `pnpm run test` | Runs the tests of each package |
| `pnpm run format` | Formats the code with Prettier |
| `pnpm run example` | Starts the Expo dev server of the example app |
| `pnpm run docs:dev` | Starts the docs site. The first run exports the example app for the demo on the home page. |
| `pnpm run clean` | Removes the build output |

To start the example app on one platform, run
`pnpm --filter example ios`, `android`, or `web`.

<details>
<summary>Repository layout</summary>

```text
.
├── docs/                  # Docusaurus documentation site
├── example/               # Expo Router app, also the live demo
├── packages/
│   ├── core/              # Theme engine and provider
│   ├── components/        # The components
│   ├── icons/             # Icon-library adapters for the iconResolver
│   ├── cli/               # The rootnative CLI
│   ├── rootnative/        # Short name for the CLI
│   └── utils/             # Internal helpers, bundled into components (not published)
├── templates/             # Templates for `rootnative create`
│   ├── blank/
│   └── with-router/
├── registry/              # Generated component metadata for the CLI
├── scripts/               # Generators (registry, llms.txt, brand) and checks
├── turbo.json
└── pnpm-workspace.yaml
```

</details>

## 🤝 Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before you open a pull request.

## 🙏 Credits

- The default theme follows [Material Design 3](https://m3.material.io/) by
  Google.
- [`@material/material-color-utilities`](https://github.com/material-foundation/material-color-utilities)
  makes the colour roles of `createMaterialTheme`.

## 📄 License

[MIT](LICENSE) © 2025 Root Native
