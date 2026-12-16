---
sidebar_position: 3
description: Install Root Native UI into an existing app — peer dependencies, provider setup, and the Expo SDK 58 runtime the library targets.
---

# Installation

## Prerequisites

- Expo SDK 58 (if you use Expo)
- React Native `>=0.88.0 <0.89.0` (developed and tested against 0.88.2)
- React `>=19.3.0 <20.0.0`

The library works in an Expo app and in a bare React Native app with no Expo.
Each release of `@rootnative/core` and `@rootnative/components` is bundled in
both before it's published.

## Platforms

| Platform | Status |
| --- | --- |
| iOS | Supported |
| Android | Supported |
| Web | Supported on [`@rootnative/web`](https://rootnative.org/web/) `>=0.2.1 <0.3.0`, which we recommend, and on `react-native-web` 0.21. Without Expo, see [Web without Expo](./web-without-expo.md), which uses `react-native-web` |
| Electron, macOS, Windows, other hosts | Not tested. An Electron renderer runs the [Web without Expo](./web-without-expo.md#electron) recipe; that page lists the remaining checks |

For the web, install `react-dom` and one of the two web runtimes:

- `@rootnative/web`, which we recommend: install `react-dom` and
  `@rootnative/web-expo`, then wrap your Metro config with `withRootNative`.
  The [Expo page](https://rootnative.org/web/expo) of `@rootnative/web`
  has the steps.
- `react-native-web`, the default of Expo:
  `npx expo install react-dom react-native-web`.

You can change the runtime later. Your component code stays the same.

Some behavior is different on the web. For example, dialogs, menus and sheets
keep the keyboard focus inside, and `hitSlop` has no effect on
`react-native-web`. See [Accessibility](./accessibility.md) for the full list.

## Supported runtime

The library targets **one SDK band, not a floor.** Expo SDK 58 is the whole
supported range today, so `SDK 58+` is not correct. The peer ranges stop below
React Native 0.89 and below Reanimated 4.8, which the next SDK will carry.

The reason: Reanimated and `react-native-worklets` move together, and each pair
works with one React Native band. Reanimated 4.7 needs worklets 0.13.x and
React Native 0.86 to 0.88, and React 19.2.3 does not pair with React Native
0.88. A wider range would let a package manager mix a new Reanimated with an
old worklets, and that pair can't install. So a second SDK needs a second
release line, not a wider range.

The example app and the templates pin the same SDK 58 runtime.

## Install packages

<PackageManagerTabs cmd="npm install @rootnative/core @rootnative/components" />

### Peer dependencies

**npm and pnpm install the required peers for you.** Only one entry below is optional, the icon font, and no package manager installs an optional peer. Yarn classic installs no peers at all, so with Yarn you add the whole list by hand. The simplest path is to install the full list once. Then every component and theming feature works:

<PackageManagerTabs cmd="npm install react-native-safe-area-context react-native-svg react-native-reanimated react-native-worklets @react-native-vector-icons/material-design-icons" />

On Expo, prefer `npx expo install` with the same package list, so every version matches your SDK. Add `expo-font` to the list when you install the icon font: it loads the font at run time.

On bare React Native, don't install `expo-font`: it needs the Expo runtime. These packages have native code, so run `pod install` in `ios/` and build the app again. The icon font needs one more step on iOS; see [Icons](./icons#bare-react-native).

What each package does, and which one you can leave out:

| Package | Status | Powers | Skip when |
|---------|--------|--------|-----------|
| `react-native-reanimated` | **required** | `@rootnative/inertia`, and through it `ThemeProvider`, the state-layer transitions, and the gesture-driven components (Slider, Switch) | Never. `ThemeProvider` imports `@rootnative/inertia`, and inertia imports Reanimated, so each app needs it |
| `react-native-worklets` | **required** | The worklet runtime of Reanimated 4 | Never |
| `react-native-safe-area-context` | **required** | Safe-area insets in AppBar, BottomAppBar, BottomSheet, Dialog, Layout, Menu, NavigationBar, NavigationDrawer, Portal, SearchView, SideSheet, Snackbar, Toolbar and Tooltip | Never |
| `@react-native-vector-icons/material-design-icons` | optional | `mdiResolver` from `@rootnative/components/mdi`, the MaterialDesignIcons resolver for string icon names (`leadingIcon="check"`). On Expo it needs `expo-font` to load the font at run time | You pass your own `iconResolver`, or you never pass a string icon name. Only the `mdi` subpath imports the package, so a bundler without Expo needs no alias; see [Web without Expo](./web-without-expo.md#5-choose-an-icon-set) |
| `react-native-svg` | **required** | CircularProgress and LoadingIndicator | Never |
| `@rootnative/inertia` | **required** | Every animation in the library: the [motion tokens](./motion), the state layers, and the gesture-driven components | Never. It's a required peer of both `@rootnative/core` and `@rootnative/components`, so npm and pnpm install it for you. Only with Yarn do you add it by hand |

> **Two of these used to be optional, and they are required now.** The library imports `react-native-safe-area-context` and `react-native-svg` **statically**, and you can't skip a static import. A lazy `require()` in a try/catch is the natural shape of an optional peer, but it doesn't survive the build; see the comment in `src/safe-area.tsx`. Metro builds its module graph from the literal import calls, so it fails with `Unable to resolve module` before any runtime fallback can run. The optional status advertised a fallback that never ran. The icon font went the other way. It is optional, because its only import sits behind the `@rootnative/components/mdi` subpath, which the root entry never loads. That import is `@react-native-vector-icons/material-design-icons`, the package Expo recommends in place of `@expo/vector-icons` ([Expo blog](https://expo.dev/blog/moving-away-from-expo-vector-icons)). Don't install both: the two packages register the same font, and the glyphs render as `?`.

> **Reanimated and Worklets are optional peers in the `package.json` of `@rootnative/components`, but each app needs them.** `ThemeProvider` uses the `MotionConfig` of `@rootnative/inertia`, and that module imports Reanimated. So an app that shows only Typography needs them too.

[`createMaterialTheme`](./theming#generate-a-theme-from-a-seed-color) needs no extra install. `@rootnative/core` bundles the MD3 color engine (`@material/material-color-utilities`) behind the `@rootnative/core/create-theme` subpath. A project that defines its themes by hand never loads it.

`react-native-reanimated` is SDK-vetted, and Expo Go on SDK 58 links it already: its native code ships inside the Expo Go binary, so you need no custom dev client. You still install the JavaScript package yourself, and `npx expo install` picks the version that matches your SDK. Reanimated 4 runs on `react-native-worklets`, and that is why you install the two together. Root Native never calls Reanimated directly. It animates through [`@rootnative/inertia`](./motion), which sits on top of Reanimated.

> **Expo SDK 58 bundles the worklets Babel plugin, so there is nothing to configure.** On bare React Native, add `'react-native-worklets/plugin'` to the `plugins` of your `babel.config.js`, as the last entry.
>
> **Vite, webpack, Electron and other bundlers without Metro** skip `node_modules` by default, so the plugin never reaches the library and nothing animates. [Web without Expo](./web-without-expo.md) has the include list and the full config.

If you pass **string icon names** (for example `leadingIcon="check"`), register a resolver on `ThemeProvider`. For [`MaterialDesignIcons`](https://pictogrammers.com/library/mdi/) from `@react-native-vector-icons/material-design-icons` (installed above), pass `mdiResolver` from `@rootnative/components/mdi`, as the setup below shows. Without a resolver, a string name renders nothing, and the library logs one warning. See the [Icons guide](./icons) for details.

To use [Lucide](https://lucide.dev), [Phosphor](https://phosphoricons.com), or another vector-icon set as the default, install `@rootnative/icons`. It has the built-in adapter helpers:

<PackageManagerTabs cmd="npm install @rootnative/icons" />

## Setup

Wrap your root component in `ThemeProvider`. The `iconResolver` renders string icon names. `mdiResolver` is the MaterialDesignIcons resolver, and the [Icons guide](./icons) shows the others:

```tsx
import { mdiResolver } from '@rootnative/components/mdi'
import { ThemeProvider } from '@rootnative/core'

export default function App() {
  return (
    <ThemeProvider iconResolver={mdiResolver}>
      {/* Your app */}
    </ThemeProvider>
  )
}
```

### With Expo Router

```tsx
// app/_layout.tsx
import { Slot } from 'expo-router'
import { mdiResolver } from '@rootnative/components/mdi'
import { ThemeProvider } from '@rootnative/core'

export default function RootLayout() {
  return (
    <ThemeProvider iconResolver={mdiResolver}>
      <Slot />
    </ThemeProvider>
  )
}
```

> **Expo Router has its own peer set**: `expo-linking`, `expo-constants`, `react-native-screens`, and `@expo/metro-runtime` (for the web). Yarn classic doesn't install these either. `npx expo install expo-router expo-linking expo-constants react-native-screens @expo/metro-runtime` installs all of them with SDK-matched versions.

## Importing Components

Each component has its own subpath export, so the bundler can tree-shake the rest:

```tsx
import { Button } from '@rootnative/components/button'
import { Card } from '@rootnative/components/card'
import { Typography } from '@rootnative/components/typography'
```

You can also import from the root entry, but a subpath import is better:

```tsx
import { Button, Card, Typography } from '@rootnative/components'
```
