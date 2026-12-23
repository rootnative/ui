---
sidebar_position: 3
description: Install Root Native UI into an existing app — peer dependencies, provider setup, and the Expo SDK 57, 58 and 59 runtimes the library targets.
---

# Installation

## Prerequisites

- Expo SDK 57, 58 or 59 (if you use Expo)
- React Native `0.86`, `0.88` or `0.89` (the peer range is
  `~0.86.0 || ~0.88.0 || ~0.89.0`)
- React `19.2.3` with React Native 0.86, or `>=19.3.0 <20.0.0` (the peer
  range is `~19.2.3 || >=19.3.0 <20.0.0`)

The library works in an Expo app and in a bare React Native app with no Expo.
Each release of `@rootnative/core` and `@rootnative/components` is bundled in
both before it's published.

## Platforms

| Platform | Status |
| --- | --- |
| iOS | Supported |
| Android | Supported |
| Web | Supported on [`@rootnative/web`](https://rootnative.org/web/) `>=0.2.1 <0.4.0`, which we recommend, and on `react-native-web` 0.21. Without Expo, see [Web without Expo](./web-without-expo.md), which uses `react-native-web` |
| Electron, macOS, Windows, other hosts | Not tested. An Electron renderer runs the [Web without Expo](./web-without-expo.md#electron) recipe; that page lists the remaining checks |

For the web, install `react-dom` and one of the two web runtimes:

- `@rootnative/web`, which we recommend: install `react-dom` and
  `@rootnative/web-expo`, then wrap your Metro config with `withRootNative`.
  The [Expo page](https://rootnative.org/web/expo/) of `@rootnative/web`
  has the steps.
- `react-native-web`, the default of Expo:
  `npx expo install react-dom react-native-web`.

You can change the runtime later. Your component code stays the same.

Some behavior is different on the web. For example, dialogs, menus and sheets
keep the keyboard focus inside, and `hitSlop` has no effect on
`react-native-web`. See [Accessibility](./accessibility.md) for the full list.

## Supported runtime

The library names each Expo SDK that it supports. It states no floor, so
`SDK 58+` is not correct.

| Expo SDK | React Native | Reanimated | worklets | Root Native UI |
| --- | --- | --- | --- | --- |
| 59 | 0.89 | 4.8 | 0.14 | `0.1.2` and later, with `@rootnative/inertia` `0.1.2` and later |
| 58 | 0.88 | 4.7 | 0.13 | `0.0.1` and later |
| 57 | 0.86 | 4.5 | 0.10 | `0.1.3` and later, with `@rootnative/inertia` `0.1.3` and later |

A breaking release starts a new line, such as `0.2.x` after `0.1.x`. When a
new line drops an Expo SDK, the row of that SDK names the older line. The row
also gives its install command, such as
`npm install @rootnative/core@~0.1.0 @rootnative/components@~0.1.0`. That line
still gets fixes for crashes, security problems, and problems that you report.
`rootnative upgrade` keeps a project in its line.

Each peer range has one part for each SDK: `react-native` is
`~0.86.0 || ~0.88.0 || ~0.89.0`. Reanimated and `react-native-worklets` move
together: Reanimated 4.5 needs worklets 0.10, 4.7 needs 0.13, and 4.8 needs
0.14.
Keep the three packages on the versions of one SDK. `npx expo install` does
that for you. A mix, such as Reanimated 4.8 with worklets 0.13, can't install.

On the web, an Expo SDK 59 app uses `@rootnative/web`. Expo SDK 59 installs
`react-native-web` 0.22, and the library isn't tested on it yet.

On the web, an Expo SDK 57 app uses `react-native-web`. `react-native-svg`
15.15.4, the version of SDK 57, reads `Touchable` from React Native when it
loads, and `@rootnative/web` doesn't have `Touchable` yet. The built output of
`@rootnative/components` imports `react-native-svg`, so on `@rootnative/web`
the web export of an SDK 57 app fails.

On Expo SDK 57, install Reanimated 4.5.3 or later in a development build or a
store build. Reanimated 4.5.0 to 4.5.2 can show a view at its `initial` value
after its animation ends
([details](https://rootnative.org/inertia/installation/#prerequisites)). Expo
Go 57 runs 4.5.1.

The example app and the templates pin the SDK 58 runtime.

### Inertia versions

Root Native UI and `@rootnative/inertia` have separate version numbers. The
table shows which versions work together:

| Root Native UI | `@rootnative/inertia` |
| --- | --- |
| `0.2.0` and later | `0.1.x` |
| `0.1.1` and later `0.1.x` | `0.1.x`, or `0.0.26` and later `0.0.x` |
| `0.0.1` to `0.1.0` | `0.0.26` and later `0.0.x` |

Expo SDK 57 and 59 need a newer inertia; see the table in
[Supported runtime](#supported-runtime).

To check your project, run `npx rootnative doctor`. When the versions don't
match, it prints the install command that fixes them.

## Install packages

<PackageManagerTabs cmd="npm install @rootnative/core @rootnative/components" />

### Peer dependencies

**npm and pnpm install the required peers for you.** Only one entry below is optional, the icon font, and no package manager installs an optional peer. Yarn classic installs no peers at all, so with Yarn you add the whole list by hand. The simplest path is to install the full list once. Then every component and theming feature works:

<PackageManagerTabs cmd="npm install react-native-safe-area-context react-native-svg react-native-reanimated react-native-worklets @react-native-vector-icons/material-design-icons" />

On Expo, prefer `npx expo install` with the same package list, so every version matches your SDK. Add `expo-font` to the list when you install the icon font: it loads the font at run time.

On bare React Native, don't install `expo-font`: it needs the Expo runtime. These packages have native code, so run `pod install` in `ios/` and build the app again. The icon font needs one more step on iOS; see [Icons](./icons.md#bare-react-native).

What each package does, and which one you can leave out:

| Package | Status | Powers | Skip when |
|---------|--------|--------|-----------|
| `react-native-reanimated` | **required** | `@rootnative/inertia`, and through it `ThemeProvider`, the state-layer transitions, and the gesture-driven components (Slider, Switch) | Never. `ThemeProvider` imports `@rootnative/inertia`, and inertia imports Reanimated, so each app needs it |
| `react-native-worklets` | **required** | The worklet runtime of Reanimated 4 | Never |
| `react-native-safe-area-context` | **required** | Safe-area insets in AppBar, BottomAppBar, BottomSheet, Dialog, Layout, Menu, NavigationBar, NavigationDrawer, Portal, SearchView, SideSheet, Snackbar, Toolbar and Tooltip | Never |
| `@react-native-vector-icons/material-design-icons` | optional | `mdiResolver` from `@rootnative/components/mdi`, the MaterialDesignIcons resolver for string icon names (`leadingIcon="check"`). On Expo it needs `expo-font` to load the font at run time | You pass your own `iconResolver`, or you never pass a string icon name. Only the `mdi` subpath imports the package, so a bundler without Expo needs no alias; see [Web without Expo](./web-without-expo.md#5-choose-an-icon-set) |
| `react-native-svg` | **required** | CircularProgress and LoadingIndicator | Never |
| `@rootnative/inertia` | **required** | Every animation in the library: the [motion tokens](./motion.md), the state layers, and the gesture-driven components | Never. It's a required peer of both `@rootnative/core` and `@rootnative/components`, so npm and pnpm install it for you. Only with Yarn do you add it by hand |

> **Two of these used to be optional, and they are required now.** The library imports `react-native-safe-area-context` and `react-native-svg` **statically**, and you can't skip a static import. A lazy `require()` in a try/catch is the natural shape of an optional peer, but it doesn't survive the build; see the comment in `src/safe-area.tsx`. Metro builds its module graph from the literal import calls, so it fails with `Unable to resolve module` before any runtime fallback can run. The optional status advertised a fallback that never ran. The icon font went the other way. It is optional, because its only import sits behind the `@rootnative/components/mdi` subpath, which the root entry never loads. That import is `@react-native-vector-icons/material-design-icons`, the package Expo recommends in place of `@expo/vector-icons` ([Expo blog](https://expo.dev/blog/moving-away-from-expo-vector-icons)). Don't install both: the two packages register the same font, and the glyphs render as `?`.

> **Each app needs Reanimated and Worklets, also an app that shows only Typography.** `ThemeProvider` uses the `MotionConfig` of `@rootnative/inertia`, and that module imports Reanimated.

[`createMaterialTheme`](./theming.md#generate-a-theme-from-a-seed-color) needs no extra install. `@rootnative/core` bundles the MD3 color engine (`@material/material-color-utilities`) behind the `@rootnative/core/create-theme` subpath. A project that defines its themes by hand never loads it.

`react-native-reanimated` is SDK-vetted, and Expo Go on SDK 58 links it already: its native code ships inside the Expo Go binary, so you need no custom dev client. You still install the JavaScript package yourself, and `npx expo install` picks the version that matches your SDK. Reanimated 4 runs on `react-native-worklets`, and that is why you install the two together. Root Native never calls Reanimated directly. It animates through [`@rootnative/inertia`](./motion.md), which sits on top of Reanimated.

> **Expo SDK 58 bundles the worklets Babel plugin, so there is nothing to configure.** On bare React Native, add `'react-native-worklets/plugin'` to the `plugins` of your `babel.config.js`, as the last entry.
>
> **Vite, webpack, Electron and other bundlers without Metro** skip `node_modules` by default, so the plugin never reaches the library and nothing animates. [Web without Expo](./web-without-expo.md) has the include list and the full config.

If you pass **string icon names** (for example `leadingIcon="check"`), register a resolver on `ThemeProvider`. For [`MaterialDesignIcons`](https://pictogrammers.com/library/mdi/) from `@react-native-vector-icons/material-design-icons` (installed above), pass `mdiResolver` from `@rootnative/components/mdi`, as the setup below shows. Without a resolver, a string name renders nothing, and the library logs one warning. See the [Icons guide](./icons.md) for details.

To use [Lucide](https://lucide.dev), [Phosphor](https://phosphoricons.com), or another vector-icon set as the default, install `@rootnative/icons`. It has the built-in adapter helpers:

<PackageManagerTabs cmd="npm install @rootnative/icons" />

## Setup

Wrap your root component in `ThemeProvider`. The `iconResolver` renders string icon names. `mdiResolver` is the MaterialDesignIcons resolver, and the [Icons guide](./icons.md) shows the others:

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
