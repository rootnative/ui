---
sidebar_position: 5
description: Change MD3, make a branded theme from a seed color, or give the theme engine the tokens of your own design system.
---

# Theming

Root Native UI ships with Material Design 3. You can change MD3, or make a branded theme from a seed color. The theme engine also takes the tokens of your own design system, for your own components. The library components need the MD3 roles; see [Custom design systems](#custom-design-systems).

## Material Design 3 (default)

### ThemeProvider

Wrap your app with `ThemeProvider` to supply the MD3 theme:

```tsx
import { ThemeProvider } from '@rootnative/core'
import { lightTheme } from '@rootnative/material3/theme'

export default function App() {
  return (
    <ThemeProvider theme={lightTheme}>
      {/* All components use the light theme */}
    </ThemeProvider>
  )
}
```

Pass a `theme` when your own code calls `useTheme()`. Without one, `useTheme()`
returns a theme with no tokens and prints one warning in development. The library
components then use the light MD3 theme.

`ThemeProvider` also takes `iconResolver`, which renders string icon names
such as `leadingIcon="check"`. Pass `mdiResolver` from
`@rootnative/material3/mdi` for MaterialDesignIcons, or your own resolver.
See the [Icons guide](./icons.md). The examples on this page leave it out
because they show the theme props only.

If you copy the components with the CLI, import the themes from
[your own theme file](./cli.md#the-theme-file), `@/lib/rootnative-theme`, in place of
`@rootnative/material3/theme`.

### Dark mode

Pass the built-in dark theme:

```tsx
import { ThemeProvider } from '@rootnative/core'
import { darkTheme } from '@rootnative/material3/theme'

<ThemeProvider theme={darkTheme}>
  {/* Dark mode */}
</ThemeProvider>
```

To follow the system preference, pass both themes as a `{ light, dark }` pair.
The provider reads the OS setting and keeps following it as it changes:

```tsx
import { ThemeProvider } from '@rootnative/core'
import { lightTheme, darkTheme } from '@rootnative/material3/theme'

export default function App() {
  return (
    <ThemeProvider theme={{ light: lightTheme, dark: darkTheme }}>
      {/* Follows the system theme */}
    </ThemeProvider>
  )
}
```

On a static web export (`web.output: 'static'`), the server cannot read the
system setting, so it renders the light theme. The provider keeps the light
theme while the client hydrates, then switches to the system setting on the
render after hydration. A reader with a dark system setting sees the light
theme until hydration ends, which takes seconds on a phone. You don't need a
hydration gate around `mode`. The
[static export note](./responsive.md#notes) explains why the provider waits.
To hide the light page from that reader, see
[The first paint of a static export](#the-first-paint-of-a-static-export).

`createMaterialTheme()` returns a pair already, so rename on destructure:

```tsx
import { createMaterialTheme } from '@rootnative/material3/create-theme'

const { lightTheme: light, darkTheme: dark } = createMaterialTheme('#006A6A')

<ThemeProvider theme={{ light, dark }}>{children}</ThemeProvider>
```

### Letting the user choose

A provider with a theme pair gives descendants `useThemeMode()`:

```tsx
import { useThemeMode } from '@rootnative/core'

function ThemeToggle() {
  const { mode, scheme, setMode } = useThemeMode()

  return (
    <Button onPress={() => setMode(scheme === 'dark' ? 'light' : 'dark')}>
      {scheme === 'dark' ? 'Light mode' : 'Dark mode'}
    </Button>
  )
}
```

The hook returns four values:

| Value | Type | Meaning |
|-------|------|---------|
| `mode` | `'system' \| 'light' \| 'dark'` | The mode you asked for. `'system'` means "follow the OS" |
| `scheme` | `'light' \| 'dark'` | The scheme on screen, with `'system'` resolved |
| `setMode` | `(mode) => void` | Switches the mode. Saves it when `storage` is set |
| `isReady` | `boolean` | `false` until a saved mode loads. Always `true` without `storage` |

Read `scheme`, not `mode`, when you need to know which theme renders. `mode`
can be `'system'`, and that doesn't tell you. Use `scheme` to sync anything
outside the theme, most often the status bar:

```tsx
import { useThemeMode } from '@rootnative/core'
import { StatusBar } from 'expo-status-bar'

function ThemedStatusBar() {
  const { scheme } = useThemeMode()

  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
}
```

`useThemeMode()` throws when the nearest provider got a single theme, not a
pair. There is no mode to control in that case, so the hook throws instead of
a mode that the provider can't honour.

`useThemeScheme()` returns only the scheme, and it never throws. Under a
single theme, or with no provider, it returns `null`. Use it in code that
must work under each provider:

```tsx
import { useThemeScheme } from '@rootnative/core'

function useBrandLogo() {
  const scheme = useThemeScheme()

  return scheme === 'dark' ? logoOnDark : logoOnLight
}
```

### Remembering the choice

`@rootnative/core` takes no storage dependency. Pass any object with
`getItem`/`setItem` (AsyncStorage, MMKV, or `localStorage`). The provider
saves the mode on change and restores it on launch. Both methods can be sync
or async:

```tsx
import AsyncStorage from '@react-native-async-storage/async-storage'

<ThemeProvider
  theme={{ light: lightTheme, dark: darkTheme }}
  storage={AsyncStorage}
>
  {children}
</ThemeProvider>
```

On the web, pass `localStorage` itself. `localStorage` throws in `getItem` or
`setItem` when site data is blocked, or in some private windows. The provider
catches that and keeps `defaultMode`. You need no wrapper. Guard the access
only for a static export, where the server has no `window`:

```tsx
const storage = typeof window === 'undefined' ? undefined : window.localStorage

<ThemeProvider
  theme={{ light: lightTheme, dark: darkTheme }}
  storage={storage}
>
  {children}
</ThemeProvider>
```

A storage read takes a moment, so the first frame renders with `defaultMode`
before the saved mode arrives. Gate your splash screen on `isReady` to avoid a
visible flash:

```tsx
function Gate({ children }) {
  const { isReady } = useThemeMode()

  if (!isReady) {
    return null // or keep the splash screen up
  }

  return children
}
```

To drive the mode from your own state, pass `mode` and `onModeChange`. The
provider then never changes the mode on its own, and it ignores `storage`.
Your state is the source of truth, and a write behind it would restore a stale
value on the next launch.

### The types of the mode

`@rootnative/core` exports a type for each part of the light and dark mode:

| Type | What it is |
|------|------------|
| `ThemeMode` | `'system' \| 'light' \| 'dark'`: the mode you ask for. Use it for your own state, with `mode` and `onModeChange` |
| `ColorScheme` | `'light' \| 'dark'`: the scheme on screen |
| `ThemePair` | `{ light, dark }`: the two themes that you pass to `theme` |
| `ThemeModeStorage` | An object with `getItem` and `setItem`: what you pass to `storage`. Use it to type your own wrapper |
| `ThemeModeContextValue` | The object that `useThemeMode()` returns |

### The first paint of a static export

The HTML of a static export holds the light theme, because the server cannot
read the system setting of the reader. react-native-web writes each theme
color into the HTML as an inline style, and CSS in the HTML shell cannot
change an inline style. So a reader with a dark system setting sees the light
page until the script downloads and hydrates. A mode that `storage` restores
loads after hydration too, so a reader who chose dark sees the same light
page.

This was measured on a page that loads 2.6 MB of script, in Chromium with a
dark color scheme:

| Profile | Time in the light theme |
|---------|-------------------------|
| Fast computer, no throttle | 1.3 s |
| CPU 4×, 6.4 Mbit/s, 150 ms latency | 5.5 s |

`@rootnative/core/static-export` hides that light page. Add its script and its
CSS to the HTML shell. With Expo Router, the shell is `app/+html.tsx`:

```tsx
import { darkTheme } from '@rootnative/material3/theme'
import {
  schemeGuardCss,
  schemeGuardScript,
} from '@rootnative/core/static-export'
import { ScrollViewStyleReset } from 'expo-router/html'
import type { PropsWithChildren } from 'react'

const SCHEME_GUARD_CSS = schemeGuardCss({
  background: darkTheme.colors.background,
})

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <ScrollViewStyleReset />
        <script dangerouslySetInnerHTML={{ __html: schemeGuardScript() }} />
        <style dangerouslySetInnerHTML={{ __html: SCHEME_GUARD_CSS }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
```

The guard works in three steps:

1. The script runs before the body paints. It reads the stored mode, then the
   system setting, and writes the scheme to `<html>` as
   `data-rootnative-scheme`.
2. For the dark scheme, the CSS hides `#root` and paints `background` under it.
3. On the first render after hydration, with the stored mode loaded,
   `ThemeProvider` writes `data-rootnative-theme-ready` on `<html>`. The CSS
   then stops, and the page shows in the dark theme.

A reader with a light scheme sees no change. Without JavaScript the script
does not run, so nothing is hidden. The hidden page keeps its layout, so
nothing moves when it shows.

The guard has a cost. A reader with a dark scheme sees the content when
hydration ends, not when the HTML arrives, so the Largest Contentful Paint is
later for that reader. If the theme is not ready after 8 seconds, the page
shows anyway. That limit is for a script that fails to load.

| Function | Option | Default | Meaning |
|----------|--------|---------|---------|
| `schemeGuardScript` | `storageKey` | `THEME_MODE_STORAGE_KEY` | The `localStorage` key of the stored mode. `null` reads the system setting only |
| `schemeGuardCss` | `background` | — | The color under the hidden page. Use the background of the dark theme |
| `schemeGuardCss` | `rootSelector` | `'#root'` | The element to hide. Expo hydrates into `#root` |
| `schemeGuardCss` | `timeoutMs` | `8000` | The time before the page shows anyway |

The script reads the key that `ThemeProvider` writes through `storage`. On
web, `localStorage` and AsyncStorage both keep the mode under that key. The
script cannot see a mode that the app passes as `mode` from its own state.
For that app, pass the `localStorage` key the app writes as `storageKey`, or
pass `null`. With `null`, a reader who chose light on a dark system waits for
hydration, but never sees the wrong theme.

### With Expo Router and React Navigation

A navigator draws its own screen container, and it can also draw a header, a
drawer sheet and a tab bar. It takes their colors from its own navigation
theme, not from `ThemeProvider`. When the app gives it no navigation theme, it
uses its light default. A dark Root Native theme then shows a light screen
behind any content that does not paint its own background.

Expo Router uses its own copy of React Navigation, so the same two ways apply
to both.

**1. Color the screen container.** Use this way when the header, the drawer
and the tabs are Root Native components. Only the screen background then needs
the theme. Set `contentStyle` in the `Stack` `screenOptions`:

```tsx
import { useTheme, useThemeMode } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

// Reads the theme, so it must be below ThemeProvider.
function ThemedStack() {
  const theme = useTheme<MaterialTheme>()
  const { scheme } = useThemeMode()

  return (
    <>
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      />
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </>
  )
}
```

**2. Give the navigator a theme.** Use this way when the app keeps a navigator
header, drawer or tab bar. Map the Root Native color roles to the six navigation
colors:

```tsx
import { useTheme, useThemeMode } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/material3/theme'
import {
  DarkTheme as NavigationDarkTheme,
  DefaultTheme as NavigationDefaultTheme,
  ThemeProvider as NavigationThemeProvider,
} from 'expo-router'
import { useMemo, type ReactNode } from 'react'

function NavigationTheme({ children }: { children: ReactNode }) {
  const theme = useTheme<MaterialTheme>()
  const { scheme } = useThemeMode()

  const navigationTheme = useMemo(
    () => ({
      ...(scheme === 'dark' ? NavigationDarkTheme : NavigationDefaultTheme),
      colors: {
        primary: theme.colors.primary,
        background: theme.colors.background,
        card: theme.colors.surface,
        text: theme.colors.onSurface,
        border: theme.colors.outlineVariant,
        notification: theme.colors.error,
      },
    }),
    [scheme, theme],
  )

  return (
    <NavigationThemeProvider value={navigationTheme}>
      {children}
    </NavigationThemeProvider>
  )
}
```

With React Navigation and no Expo Router, import `DarkTheme` and
`DefaultTheme` from `@react-navigation/native`, and pass the same object to
`<NavigationContainer theme={navigationTheme}>`.

Obey these rules:

- Keep the `useMemo`. A new theme object on each render updates the navigation
  theme context, and each component that reads it renders again.
- Put the navigation theme provider, or `NavigationContainer`, below the
  Root Native `ThemeProvider`. The mapping calls `useTheme()` and
  `useThemeMode()`, and they need the Root Native provider above them.
- `expo-router` also exports a `ThemeProvider` and a `useTheme`. Import one of
  each pair with an alias, as above.

The navigation theme needs a `dark` flag, and the MD3 theme has none. The
spread of `NavigationDarkTheme` or `NavigationDefaultTheme` supplies it, from
`scheme`. `useThemeMode()` needs a `{ light, dark }` pair and throws for a
single theme. With a single theme, you know which theme you gave, so spread the
matching navigation theme directly.

To put `NavigationDrawer` items in the `drawerContent` of a navigator drawer,
see [In a navigator drawer](./components/navigation-drawer.mdx#in-a-navigator-drawer).
To color the native tabs of Expo Router, see [System tab bar](./native-tabs.md).

### Nested providers

Put a second `ThemeProvider` inside the root one to give one part of the app
its own theme, for example the colors of an image:

```tsx
import { ThemeProvider } from '@rootnative/core'
import { createMaterialTheme } from '@rootnative/material3/create-theme'
import { useMemo, type ReactNode } from 'react'

function ImageTheme({ seed, children }: { seed: string; children: ReactNode }) {
  const themes = useMemo(() => {
    const { lightTheme: light, darkTheme: dark } = createMaterialTheme(seed)
    return { light, dark }
  }, [seed])

  return <ThemeProvider theme={themes}>{children}</ThemeProvider>
}
```

A nested provider takes these values from its parent:

| Value | Rule |
|-------|------|
| Icon resolver | A nested provider with no `iconResolver` uses the resolver of its parent. |
| Mode | A nested provider with a pair, below a parent with a pair, follows the mode of the parent when it gets none of `mode`, `defaultMode` and `storage`. `useThemeMode()` below it reports the mode of the parent, and `setMode()` sets the mode of the parent. |
| Named transitions | The `MotionConfig` of the nested provider merges with the one above it, so the named transitions of the app stay. |

To give the nested part a mode of its own, pass `mode`, `defaultMode` or
`storage`. Every provider uses the same storage key, so a nested provider with
`storage` overwrites the mode that the root provider stored.

A nested provider with a single theme has no mode, so `useThemeMode()` throws
below it, as it does below a root provider with a single theme.

**An overlay carries the nested theme.** `Dialog`, `Menu`, `Tooltip`,
`BottomSheet`, `SearchView`, the modal `NavigationDrawer`, the modal
`SideSheet` and the snackbar render through a `Portal` at the `PortalHost`, which is usually above the
nested provider. `Portal` reads the theme, the mode, the icon resolver and the
named transitions where you write the overlay, and provides them again at the
host. So the overlay surface and every component in its content take the
nested theme, and a `useThemeMode()` call in a `Dialog` sets the mode of the
provider the `Dialog` is written under.

The same pair is public, for content you render at another place yourself,
for example through `createPortal` or a third-party modal:

```tsx
import { ThemeScopeProvider, useThemeScope } from '@rootnative/core'

function MyPortal({ children }: { children: ReactNode }) {
  const scope = useThemeScope()
  return createPortal(
    <ThemeScopeProvider scope={scope}>{children}</ThemeScopeProvider>,
    host,
  )
}
```

`useThemeScope()` reads the providers at the call site as one value.
`ThemeScopeProvider` provides that value to its children, as if the providers
of the call site stood there. A `ThemeProvider` below it inherits from it the
same way it inherits from a real parent.

### Override specific tokens

Spread the base theme and override individual tokens:

```tsx
import { lightTheme } from '@rootnative/material3/theme'
import type { MaterialTheme } from '@rootnative/material3/theme'

const brandTheme: MaterialTheme = {
  ...lightTheme,
  colors: {
    ...lightTheme.colors,
    primary: '#006A6A',
    onPrimary: '#FFFFFF',
  },
}

<ThemeProvider theme={brandTheme}>
  {/* Components use your custom primary color */}
</ThemeProvider>
```

:::note Color and typography keys are checked

`Colors` and `Typography` list the MD3 roles exactly. There is no index
signature, so `colors.primry` is a compile error, not a silent `string`. That
is intentional: `theme.colors.*` is the most-used expression in app code, and
a typo check there is worth more than an extra key on the MD3 palette.

For brand tokens that the MD3 scheme has no role for, put them on the theme
root, not inside `colors`. `BaseTheme` keeps its `[key: string]: unknown`
escape hatch:

```tsx
const brandTheme = {
  ...lightTheme,
  brand: { logoInk: '#101820', promoGradientFrom: '#FF6B00' },
}
```

Or define your own theme interface, as [Custom design systems](#custom-design-systems)
describes. A custom `Colors` type is yours to shape.

`Colors` and `Typography` are `type` aliases, not interfaces, so a
`declare module` augmentation can't widen them. That follows from the strict
types: a type alias is what lets a closed `Colors` still satisfy the
`colors: Record<string, string>` of `BaseTheme`.

:::

### Generate a theme from a seed color

`createMaterialTheme` runs on [`@material/material-color-utilities`](https://www.npmjs.com/package/@material/material-color-utilities), which comes **bundled with the library**. There is nothing to install. Only the `@rootnative/material3/create-theme` subpath loads it, so a project that defines its themes by hand doesn't carry it.

The subpath also imports nothing from `react-native`, so it runs in plain Node. You can print a palette from a script, check a theme in CI, or feed the roles to a design-token pipeline:

```bash
node -e "import('@rootnative/material3/create-theme').then(({ createMaterialTheme }) => console.log(createMaterialTheme('#006A6A').lightTheme.colors))"
```

It makes a complete MD3 light and dark theme from one hex color, with Google's HCT color space. It derives all 49 color roles for you:

```tsx
import { createMaterialTheme } from '@rootnative/material3/create-theme'
import { ThemeProvider } from '@rootnative/core'

const { lightTheme, darkTheme } = createMaterialTheme('#006A6A')

<ThemeProvider theme={lightTheme}>
  {/* Full MD3 palette generated from #006A6A */}
</ThemeProvider>
```

You can also pass a custom font family:

```tsx
const { lightTheme, darkTheme } = createMaterialTheme('#006A6A', {
  fontFamily: 'Inter',
})
```

This is the easiest way to make a branded theme: pick your brand color, and the function makes the whole palette. See the [Fonts](./fonts.md) guide for how to load and use custom fonts.

#### Spec-aligned options

These options map directly to MD3 spec primitives. With the defaults, the output is byte-identical to the output of the official `material-color-utilities` library.

| Option | Type | Default | Notes |
|--------|------|---------|-------|
| `variant` | [see below](#md3-scheme-variants) | `'tonalSpot'` | The MD3 scheme that derives the palettes. |
| `contrastLevel` | `'standard' \| 'medium' \| 'high'` | `'standard'` | The MD3 contrast preset. Maps to the MD3 contrast values `0 / 0.5 / 1.0`. |
| `fontFamily` | `string` | platform default | Applied to every typography style. |
| `roundness` | `number` | `1` | The corner-radius multiplier. `0` = sharp, `1` = MD3 default, `2` = doubled. |

##### MD3 scheme variants

Each variant is a spec-defined recipe in `material-color-utilities` that derives the full palette from the seed.

| Variant | When to use |
|---------|-------------|
| `'tonalSpot'` (default) | Material You default. Low-to-medium colorfulness, tertiary hue related to source. |
| `'neutral'` | Calm, low-colorfulness theme. Quieter than tonalSpot. |
| `'vibrant'` | High colorfulness primary, distinct hue rotations. |
| `'expressive'` | Playful, source hue is intentionally shifted for variety. |
| `'fidelity'` | Closely matches the seed color (high colorfulness, no hue shift). |
| `'content'` | Designed for content-driven theming (e.g. derived from images). |
| `'monochrome'` | Pure greys. Spec-legal way to get a fully neutral theme. |
| `'rainbow'` | All hues represented across the secondary/tertiary palettes. |
| `'fruitSalad'` | Distinct vibrant hues for primary/secondary/tertiary. |

```tsx
// Spec-legal monochrome theme
createMaterialTheme('#006A6A', { variant: 'monochrome' })

// Spec-legal vibrant theme
createMaterialTheme('#006A6A', { variant: 'vibrant' })
```

##### Accessibility-friendly contrast

```tsx
const { lightTheme, darkTheme } = createMaterialTheme('#006A6A', {
  contrastLevel: 'high',
})
```

`'standard'` matches the MD3 spec exactly. `'medium'` and `'high'` widen the gap between the content and container colors, which helps with WCAG AAA targets or low-vision modes.

#### Explicit overrides

These options deviate from the MD3 spec. **Use them only when no built-in `variant` covers your case.** The spec already covers most looks.

| Option | Type | Default | Notes |
|--------|------|---------|-------|
| `surfaceTone` | `'spec' \| 'neutral'` | `'spec'` | `'neutral'` flattens neutral palettes to chroma `0` while keeping a colorful primary/secondary. |
| `seedAdjustments.primary` | `number` | spec-defined | HCT chroma override for the primary palette. |
| `seedAdjustments.secondary` | `number` | spec-defined | HCT chroma override for the secondary palette. |

##### `surfaceTone: 'neutral'` — colorful brand + pure-grey surfaces

```tsx
const { lightTheme, darkTheme } = createMaterialTheme('#006A6A', {
  surfaceTone: 'neutral',
})
```

Use this option when you need a colorful primary/secondary (for example a brand color), but want untinted surfaces that are near black on OLED (a "carbon" look). For a fully neutral theme, prefer the spec-legal `variant: 'monochrome'`.

##### `seedAdjustments` — chroma overrides

```tsx
const { lightTheme, darkTheme } = createMaterialTheme('#006A6A', {
  seedAdjustments: { primary: 60, secondary: 32 },
})
```

This option overrides the HCT chroma of the primary and secondary palettes, and keeps their hues. Use it only when the spec-defined chromas come out too pastel or too vivid for your brand. Try `variant: 'vibrant'` first. It's the spec-legal answer to "the containers are too pastel".

### A neutral look with one accent color

You can take the MD3 theme to a flat, neutral look: grey surfaces, one accent color, smaller corners, and thin borders in place of shadows. This recipe combines the options above, and it needs no new API.

First, make the theme:

```tsx
import { ThemeProvider } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { createMaterialTheme } from '@rootnative/material3/create-theme'

const { lightTheme, darkTheme } = createMaterialTheme('#006A6A', {
  surfaceTone: 'neutral',
  seedAdjustments: { secondary: 0 },
  roundness: 0.5,
})

// Each level takes the values of level 0, which has no shadow.
function withoutShadows(theme: MaterialTheme): MaterialTheme {
  const { level0 } = theme.elevation

  return {
    ...theme,
    elevation: {
      level0,
      level1: level0,
      level2: level0,
      level3: level0,
      level4: level0,
      level5: level0,
    },
  }
}

const themes = {
  light: withoutShadows(lightTheme),
  dark: withoutShadows(darkTheme),
}

export default function Root() {
  return (
    <ThemeProvider theme={themes}>
      <App />
    </ThemeProvider>
  )
}
```

What each part does:

- [`surfaceTone: 'neutral'`](#surfacetone-neutral--colorful-brand--pure-grey-surfaces) makes the surfaces, borders and body text pure grey.
- `seedAdjustments: { secondary: 0 }` makes the secondary colors grey too. Without it, a tonal button, a selected chip and a selected menu item keep a pale tint of your brand color.
- `roundness: 0.5` cuts the corners in half. A card gets 6dp in place of 12dp, and a dialog gets 14dp in place of 28dp.
- `withoutShadows` removes the shadow of each component.

`surfaceTone` and `seedAdjustments` deviate from the MD3 spec. No built-in variant gives this look: `'monochrome'` has no accent color, and `'neutral'` mutes it.

Then choose the outlined variants, and give a border to each surface that floats:

```tsx
import {
  Button,
  Card,
  Column,
  Dialog,
  Menu,
  TextField,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { useTheme } from '@rootnative/core'
import { useState } from 'react'

function FileCard() {
  const { colors } = useTheme<MaterialTheme>()
  const [confirming, setConfirming] = useState(false)
  const close = () => setConfirming(false)
  const border = { borderWidth: 1, borderColor: colors.outlineVariant }

  return (
    <>
      <Card variant="outlined">
        <Card.Content>
          <Column gap="md">
            <TextField variant="outlined" label="File name" />
            <Menu
              style={border}
              anchor={
                <Button variant="outlined" shape="square">
                  Sort
                </Button>
              }
            >
              <Menu.Item label="Name" selected />
              <Menu.Item label="Date" />
            </Menu>
            <Button shape="square" onPress={() => setConfirming(true)}>
              Delete
            </Button>
          </Column>
        </Card.Content>
      </Card>
      <Dialog visible={confirming} onDismiss={close} style={border}>
        <Dialog.Title>Delete the file?</Dialog.Title>
        <Dialog.Actions>
          <Button variant="text" shape="square" onPress={close}>
            Cancel
          </Button>
        </Dialog.Actions>
      </Dialog>
    </>
  )
}
```

`Snackbar`, `FAB` and the floating `Toolbar` have no shadow in this theme either. Give them the same border if they need an edge.

#### What this theme doesn't change

| Component | What stays |
| --- | --- |
| `Button`, `IconButton` | The pill shape is the default. Set `shape="square"` on each one, or wrap the component one time in your app |
| `Switch`, `SearchBar`, the selection pill of `NavigationBar` | The pill shape |
| `Tabs` | The shape of the indicator |
| `TextField` | The filled or outlined MD3 layout. Its corners follow `roundness` |
| A vertical `Menu` | The selected item uses the tertiary color, which has a hue of its own. Set `tertiaryContainer` and `onTertiaryContainer` in `colors` to change it |

To change more than that, copy the source of a component into your app and edit it. For example, `npx rootnative add switch` gives you the source of `Switch`. See the [CLI](./cli.md) guide.

### Dynamic color

On Android 12 and later, the system makes a color palette from the wallpaper, or the user picks one in Settings. Material Design calls this dynamic color, and Android calls it Material You. The `@rootnative/material3/dynamic-color` subpath gives that palette to your themes.

It reads the palette through the native module of [`@expo/ui`](https://docs.expo.dev/versions/latest/sdk/ui/), so install that package:

```bash
npx expo install @expo/ui
```

Expo Go has the native module built in. A development build or a release build gets it when you build the app again. A bare React Native app needs [Expo modules](https://docs.expo.dev/bare/installing-expo-modules/) first.

Pass your light and dark themes to `useDynamicTheme`, and give the result to `ThemeProvider`:

```tsx
import { ThemeProvider } from '@rootnative/core'
import { darkTheme, lightTheme } from '@rootnative/material3/theme'
import { useDynamicTheme } from '@rootnative/material3/dynamic-color'

export default function Root() {
  const theme = useDynamicTheme({ light: lightTheme, dark: darkTheme })

  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <App />
    </ThemeProvider>
  )
}
```

The pair that you pass is the fallback. A pair from [`createMaterialTheme`](#generate-a-theme-from-a-seed-color) works too, so a device with no system palette shows your brand colors.

| Where the app runs | The colors that the user sees |
| --- | --- |
| Android 12 and later | The system palette |
| Android 11 and earlier | Your themes |
| iOS and the web | Your themes |

What the hook does:

- It replaces only `colors`. The typography, shape, motion and other tokens of your themes stay.
- It keeps a color role that Android doesn't have. `shadow` and a role of your own stay as your theme sets them.
- It reads the palette in the first render, so the colors of your themes never show first.
- It reads the palette again each time the app comes back to the foreground. A change that the user makes in Settings then shows.
- Light and dark mode stay with `ThemeProvider`, so `mode`, `defaultMode` and `useThemeMode` work as before.

Android has no system palette for the error roles. `error`, `onError`, `errorContainer` and `onErrorContainer` get the MD3 default colors.

#### Let the user turn it off

`isDynamicColorAvailable()` tells you if the device has a system palette. Use it to show a setting only where it does something:

```tsx
import { Switch } from '@rootnative/material3'
import { ThemeProvider } from '@rootnative/core'
import { darkTheme, lightTheme } from '@rootnative/material3/theme'
import {
  isDynamicColorAvailable,
  useDynamicTheme,
} from '@rootnative/material3/dynamic-color'
import { useState } from 'react'

const brand = { light: lightTheme, dark: darkTheme }

export default function Root() {
  const [useSystemColors, setUseSystemColors] = useState(true)
  const dynamic = useDynamicTheme(brand)

  return (
    <ThemeProvider theme={useSystemColors ? dynamic : brand}>
      {isDynamicColorAvailable() && (
        <Switch
          value={useSystemColors}
          onValueChange={setUseSystemColors}
          accessibilityLabel="Use the system colors"
        />
      )}
    </ThemeProvider>
  )
}
```

`getSystemColors()` gives the two sets of colors outside React: `{ light, dark }`, or `null` where no system palette exists.

#### Bundle size with Expo Router

Expo Router loads `@expo/ui` for `Stack.Toolbar` on Android when the package is installed. That adds about 320 KB to the Android bundle, also when your app has no `Stack.Toolbar`. The `dynamic-color` subpath itself reads only the native module, and adds almost nothing.

If your app doesn't use `Stack.Toolbar`, this rule in `metro.config.js` leaves `@expo/ui` out of Expo Router:

```js
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

const fromExpoRouter = /node_modules[\\/]expo-router[\\/]/
const upstream = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    (moduleName === '@expo/ui' || moduleName.startsWith('@expo/ui/')) &&
    fromExpoRouter.test(context.originModulePath)
  ) {
    throw new Error('@expo/ui is left out of Expo Router on purpose.')
  }
  return (upstream ?? context.resolveRequest)(context, moduleName, platform)
}

module.exports = config
```

With the rule, `Stack.Toolbar` on Android asks you to install `@expo/ui`. Your own imports of `@expo/ui` still work.

### Access theme values

Use the `useTheme` hook in any component, with the type of your theme. Without a
type, it returns [`BaseTheme`](#basetheme):

```tsx
import { useTheme } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/material3/theme'

function MyComponent() {
  const theme = useTheme<MaterialTheme>()
  return (
    <View style={{ backgroundColor: theme.colors.surface }}>
      <Text style={{ color: theme.colors.onSurface }}>Hello</Text>
    </View>
  )
}
```

### Register the type of your theme

To leave the type out of each call, register it one time. Add a file to your
app, for example `rootnative.d.ts` next to `tsconfig.json`:

```ts
import type { MaterialTheme } from '@rootnative/material3/theme'

declare module '@rootnative/core' {
  interface Register {
    theme: MaterialTheme
  }
}
```

Give the file a name that no `.ts` file next to it has. TypeScript ignores
`theme.d.ts` when the folder has a `theme.ts`, and it prints no message.

Then `useTheme()` with no type returns `MaterialTheme` in each file:

```tsx
const theme = useTheme()
theme.spacing.md // typed
```

A type at the call still wins: `useTheme<BrandTheme>()`. Register the type of
the theme that you pass to `ThemeProvider`. TypeScript can't compare the two.
This needs `@rootnative/core` `0.3.1` or later.

**With two themes.** A light and a dark theme have one type, so register that
type.

When a [custom theme holds an MD3 theme](#use-library-components-with-a-custom-theme)
under its `material` key, the app still passes one theme. Register the type of
that theme, and one call reads both groups of tokens:

```ts
import type { MaterialTheme } from '@rootnative/material3/theme'
import type { BrandTheme } from './brand-theme'

declare module '@rootnative/core' {
  interface Register {
    theme: BrandTheme & { material: MaterialTheme }
  }
}
```

```tsx
const theme = useTheme()
theme.colors.brand // your tokens
theme.material.colors.primary // the MD3 tokens
```

When a [nested provider](#nested-providers) gives one part of the app a theme of
another type, register the type that most of the app uses. Below the nested
provider, pass the type at the call: `useTheme<BrandTheme>()`. Don't register a
union of the two types: each call must then find out which theme it has.

### `applyRoundness` — scale the corner tokens directly

The [`roundness` option](#spec-aligned-options) of `createMaterialTheme` is the usual way to reshape the corners, but it's a seed-color API. When you override an existing theme instead, `applyRoundness(multiplier)` returns the same scaled `Shape` object on its own:

```tsx
import { defineTheme } from '@rootnative/core'
import { applyRoundness, lightTheme } from '@rootnative/material3/theme'

const sharp = defineTheme({
  ...lightTheme,
  shape: applyRoundness(0), // every corner square
})
```

It scales the five intermediate tokens (`cornerExtraSmall` through `cornerExtraLarge`) and **leaves `cornerNone` at 0 and `cornerFull` at 999**. Those two are sentinels, not measurements. A scale of them would do nothing, or break the pill shapes that read `cornerFull`. It rounds each result to a whole dp. The returned object carries the multiplier as `shape.roundness`, so a theme records how far you reshaped it. No component reads it, but your own code can.

## Custom design systems

The theme engine isn't tied to MD3. `ThemeProvider`, the light and dark pair,
`useThemeMode`, the storage, and `useTheme<T>()` work with any color role names
and any typography role names.

The components in `@rootnative/material3` are MD3 components. Each one reads
the MD3 color roles (`primary`, `surface`, `onSurface`, ...) and the MD3
typography roles (`bodyLarge`, `labelLarge`, ...) from the theme. So there are
three cases:

| You want | Do this |
| --- | --- |
| The library components in your brand | Keep the MD3 role names and change their values: [override tokens](#override-specific-tokens), or [make a theme from a seed color](#generate-a-theme-from-a-seed-color). Add your own tokens beside them; see [Add your own tokens to the MD3 theme](#add-your-own-tokens-to-the-md3-theme) |
| Your own components on your own tokens | Define a theme with your own role names; see [Define a custom theme](#define-a-custom-theme) |
| Both in one app | Put an MD3 theme under the `material` key of your theme; see [Use library components with a custom theme](#use-library-components-with-a-custom-theme) |

:::caution

Don't give a library component a theme with no MD3 theme in it. The component
then takes the default MD3 theme of the current scheme and ignores your theme,
also a role name that both have, such as `primary`. So it doesn't match your
design. In development, the console says so one time.

:::

### BaseTheme

All themes extend `BaseTheme`:

```tsx
interface BaseTheme {
  colors: Record<string, string>
  typography: Record<string, TypographyToken>
  // Your own token groups. This is what lets a custom theme carry extra keys
  // and still satisfy `BaseTheme`.
  [key: string]: unknown
}
```

`colors` and `typography` take any role names. `BaseTheme` has no other
group. `shape`, `spacing`, `stateLayer`, `elevation` and `motion` are MD3
groups, and they belong to [`MaterialTheme`](#type-hierarchy), the MD3 theme.

### Define a custom theme

Use `defineTheme` to make a theme with full type checks. This theme is for
your own components, which read it through `useTheme<BrandTheme>()`:

```tsx
import { defineTheme } from '@rootnative/core'
import type { BaseTheme, TypographyToken } from '@rootnative/core'

interface BrandTheme extends BaseTheme {
  colors: {
    brand: string
    brandMuted: string
    background: string
    surface: string
    text: string
    textSecondary: string
    border: string
    error: string
    success: string
    [key: string]: string
  }
  typography: {
    heading: TypographyToken
    subheading: TypographyToken
    body: TypographyToken
    caption: TypographyToken
    [key: string]: TypographyToken
  }
  // Token groups of your own, with your own names
  radius: { control: number; card: number }
  space: { sm: number; md: number; lg: number }
}

// A `TypographyToken` needs all five fields.
const font = { fontFamily: 'Inter', letterSpacing: 0 }

const brandTheme = defineTheme<BrandTheme>({
  colors: {
    brand: '#FF6B00',
    brandMuted: '#FFF3E0',
    background: '#FFFFFF',
    surface: '#F5F5F5',
    text: '#1A1A1A',
    textSecondary: '#757575',
    border: '#E0E0E0',
    error: '#D32F2F',
    success: '#388E3C',
  },
  typography: {
    heading: { ...font, fontSize: 24, fontWeight: '700', lineHeight: 32 },
    subheading: { ...font, fontSize: 18, fontWeight: '600', lineHeight: 24 },
    body: { ...font, fontSize: 16, fontWeight: '400', lineHeight: 22 },
    caption: { ...font, fontSize: 12, fontWeight: '400', lineHeight: 16 },
  },
  radius: { control: 8, card: 16 },
  space: { sm: 8, md: 16, lg: 24 },
})
```

`ThemeProvider` registers the MD3 [motion](./motion.md) transition names for a
custom theme too, because the library components animate by these names. The
values come from the `material` key of your theme. Without that key, they are
the MD3 defaults. To add names of your own, put a `MotionConfig` from
`@rootnative/inertia` below the provider.

### Add your own tokens to the MD3 theme

To use the library components and your own tokens together, extend
`MaterialTheme`. Keep each MD3 role, and put your tokens in a group of their own on
the theme root:

```tsx
import { defineTheme } from '@rootnative/core'
import { lightTheme } from '@rootnative/material3/theme'
import type { MaterialTheme } from '@rootnative/material3/theme'

interface AppTheme extends MaterialTheme {
  status: { success: string; onSuccess: string }
}

const appTheme = defineTheme<AppTheme>({
  ...lightTheme,
  colors: { ...lightTheme.colors, primary: '#FF6B00', onPrimary: '#FFFFFF' },
  status: { success: '#388E3C', onSuccess: '#FFFFFF' },
})
```

The library components read the MD3 roles, and your components read
`useTheme<AppTheme>().status`.

### Provide a custom theme

Use `ThemeProvider` for a custom theme too:

```tsx
import { ThemeProvider } from '@rootnative/core'

<ThemeProvider theme={brandTheme}>
  {/* Your app */}
</ThemeProvider>
```

### Use library components with a custom theme

Put an MD3 theme under the `material` key of each custom theme. The library
components read that key, and your components read the root of the theme:

```tsx
import { ThemeProvider } from '@rootnative/core'
import { darkTheme, lightTheme } from '@rootnative/material3/theme'

const themes = {
  light: { ...brandLight, material: lightTheme },
  dark: { ...brandDark, material: darkTheme },
}

<ThemeProvider theme={themes}>
  {/* Your app */}
</ThemeProvider>
```

`material` takes any MD3 theme, for example one from
[a seed color](#generate-a-theme-from-a-seed-color). Add it to the light theme
and to the dark theme. A nested provider replaces the whole theme, so its theme
needs a `material` key too.

### Access custom theme values

Pass your theme type as a generic to `useTheme`, or
[register it one time](#register-the-type-of-your-theme) with `theme: BrandTheme`:

```tsx
import { useTheme } from '@rootnative/core'

function MyComponent() {
  const theme = useTheme<BrandTheme>()
  // theme.colors.brand is typed as string
  return (
    <View style={{ backgroundColor: theme.colors.background }}>
      <Text style={[theme.typography.body, { color: theme.colors.text }]}>
        Hello
      </Text>
    </View>
  )
}
```

## Theme structure reference

Each theme has `colors` and `typography`. The other groups are part of
`MaterialTheme`, the MD3 theme.

| Token group | Description |
|-------------|-------------|
| `colors` | The color roles of the design system (`Record<string, string>`) |
| `typography` | The type scale variants (`Record<string, TypographyToken>`) |
| `shape` | The `roundness` multiplier plus the corner radius tokens (`cornerNone` through `cornerFull`) |
| `spacing` | The spacing scale (`xs`, `sm`, `md`, `lg`, `xl`) |
| `elevation` | The shadow levels `level0` through `level5` |
| `stateLayer` | The opacity values: `pressedOpacity`, `focusedOpacity`, `hoveredOpacity`, `draggedOpacity`, `disabledOpacity`, `disabledContainerOpacity` |
| `motion` | The duration, easing, and spring tokens; see [Motion](./motion.md) |
| `topAppBar` | MD3 only, optional. The `AppBar` geometry in dp: `horizontalPadding`, `titleStartInset`, `smallContainerHeight`, `mediumContainerHeight`, `largeContainerHeight`, `topRowHeight`, `sideSlotMinHeight`, `iconFrameSize`, `mediumTitleBottomPadding`, `largeTitleBottomPadding`; see [AppBar](./components/appbar.mdx#align-with-a-page-gutter) |

## Type hierarchy

- **`BaseTheme`**: the generic base. Each theme extends it. It has `colors` and `typography`, which take any role names, and room for token groups of your own.
- **`MaterialTheme`**: the MD3 theme. It extends `BaseTheme` with 49 color roles, 30 typography variants (15 base + 15 MD3 Expressive emphasized), the `shape`, `spacing`, `stateLayer`, `elevation` and `motion` groups, and the optional `topAppBar` tokens.

## Summary

| Goal | API |
|------|-----|
| Use MD3 defaults | `<ThemeProvider theme={lightTheme}>` |
| Dark mode | `<ThemeProvider theme={darkTheme}>` |
| Follow the OS light/dark setting | `<ThemeProvider theme={{ light, dark }}>` |
| Let the user switch theme | `const { scheme, setMode } = useThemeMode()` |
| Remember the choice | `<ThemeProvider theme={{ light, dark }} storage={AsyncStorage}>` |
| Theme the navigator screens | `Stack` `contentStyle`, or a navigation theme mapped from `useTheme()`; see [With Expo Router and React Navigation](#with-expo-router-and-react-navigation) |
| Give one part of the app its own colors | A nested `<ThemeProvider theme={{ light, dark }}>`; see [Nested providers](#nested-providers) |
| No light page for dark readers of a static export | `schemeGuardScript()` and `schemeGuardCss()` in `+html.tsx`; see [The first paint of a static export](#the-first-paint-of-a-static-export) |
| Override a few MD3 colors | Spread `lightTheme` and override |
| Branded MD3 theme from one color | `import { createMaterialTheme } from '@rootnative/material3/create-theme'` |
| Custom font | `createMaterialTheme('#color', { fontFamily: 'Inter' })`; see [Fonts](./fonts.md) |
| Switch MD3 variant | `createMaterialTheme('#color', { variant: 'vibrant' })` |
| High-contrast accessibility | `createMaterialTheme('#color', { contrastLevel: 'high' })` |
| Spec-legal monochrome | `createMaterialTheme('#color', { variant: 'monochrome' })` |
| Brand color + pure-grey surfaces (override) | `createMaterialTheme('#color', { surfaceTone: 'neutral' })` |
| Custom palette chroma (override) | `createMaterialTheme('#color', { seedAdjustments: { primary: 60 } })` |
| Neutral look: grey surfaces, one accent color, no shadows | `surfaceTone`, `seedAdjustments` and `roundness`, plus a flat `elevation`; see [A neutral look with one accent color](#a-neutral-look-with-one-accent-color) |
| Fully custom design system | `defineTheme` + `<ThemeProvider>` + `useTheme<T>()` |
