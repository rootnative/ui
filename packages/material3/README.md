<!-- Absolute URL: npm does not resolve repository-relative image paths. -->
<img src="https://raw.githubusercontent.com/rootnative/ui/main/assets/brand/rootnative-mark.png" alt="" width="88" height="88" />

# @rootnative/material3

Material Design 3 for React Native in one package: the components, the themes, and the Material You colors. It runs in Expo Go, on iOS, Android, and the web. Part of [Root Native UI](https://github.com/rootnative/ui).

## Install

```bash
pnpm add @rootnative/core @rootnative/material3 @rootnative/inertia react-native-safe-area-context react-native-svg react-native-reanimated react-native-worklets
```

Everything in that line is a **required** peer. `@rootnative/inertia` runs every
animation in the library, on Reanimated and Worklets. `ThemeProvider` imports
inertia, so each app needs all three, also an app with no interactive
component. An import from `@rootnative/material3` loads
`react-native-safe-area-context` and `react-native-svg`. Without them, the
bundle fails, also when you use none of their components.

`@react-native-vector-icons/material-design-icons` is an **optional** peer. Only the
`@rootnative/material3/mdi` subpath imports it. Install it, with `expo-font`
on Expo, and pass `iconResolver={mdiResolver}` to `ThemeProvider` to render
string icon names with MaterialDesignIcons. An app with its own `iconResolver`
never imports it. Expo is retiring `@expo/vector-icons` in favour of this
package, so the library doesn't use the old one.

`@rootnative/components` is a required peer too. It has the code that this
package exports. Import from `@rootnative/material3`, not from it.

npm and pnpm install the required peers for you. Yarn classic installs no
peers at all, so add each one by hand there, `@rootnative/components` too.

The current versions support Expo SDK 57 (React Native 0.86), Expo SDK 58
(React Native 0.88) and Expo SDK 59 (React Native 0.89). Keep Reanimated and worklets on the versions of one SDK.

> Expo Go has the native code of Reanimated and worklets already, so you need no
> development build. You still install the two packages.
>
> Reanimated 4 runs on `react-native-worklets`. **Expo SDK 58 bundles its Babel
> plugin, so there is nothing to configure.** On bare React Native, add
> `'react-native-worklets/plugin'` as the last entry of the `plugins` in your
> `babel.config.js`.

Wrap your app in `ThemeProvider` from `@rootnative/core` (see [@rootnative/core](https://www.npmjs.com/package/@rootnative/core)).

## Import

Subpath imports (preferred, so the bundler can tree-shake the rest):

```tsx
import { Button } from '@rootnative/material3/button'
import { Card } from '@rootnative/material3/card'
```

Root import:

```tsx
import { Button, Card } from '@rootnative/material3'
```

## Themes

`ThemeProvider` uses the light theme when you pass none. To follow the color scheme of the system, pass both:

```tsx
import { ThemeProvider } from '@rootnative/core'
import { darkTheme, lightTheme } from '@rootnative/material3/theme'

<ThemeProvider theme={{ light: lightTheme, dark: darkTheme }} defaultMode="system">
  {children}
</ThemeProvider>
```

| Subpath | What it has |
| --- | --- |
| `./theme` | `lightTheme`, `darkTheme`, `applyRoundness`, and the types, such as `MaterialTheme` |
| `./create-theme` | `createMaterialTheme`: a light and a dark theme from one color |
| `./dynamic-color` | `useDynamicTheme`: the system colors of Android 12 and later in your themes. It needs `@expo/ui` |

Read more in the [theming guide](https://rootnative.org/ui/theming/).

## Components

| Component | Subpath | Variants |
|-----------|---------|----------|
| Typography | `./typography` | displayLarge..labelSmall (15 MD3 type scale roles) |
| Icon | `./icon` | name, element, or render function · through the theme's `iconResolver` · decorative or labelled |
| Button | `./button` | filled, elevated, outlined, text, tonal |
| IconButton | `./icon-button` | filled, tonal, outlined, standard |
| FAB | `./fab` | primary, secondary, tertiary, surface · small, baseline, medium, large · optional extended label |
| FABMenu | `./fab-menu` | primary, secondary, tertiary · baseline, medium, large · `FABMenu.Item` actions |
| ButtonGroup | `./button-group` | standard, connected · single or multi-select toggle |
| SplitButton | `./split-button` | filled, tonal, elevated, outlined · 5 sizes · a trailing button that opens a menu |
| AppBar | `./appbar` | small, center-aligned, medium, large |
| Card | `./card` | elevated, filled, outlined |
| Carousel | `./carousel` | multi-browse, hero, uncontained, full-screen · keyline masking · snapping |
| Chip | `./chip` | assist, filter, input, suggestion |
| Avatar | `./avatar` | image, icon, or text initials · 5 sizes (extraSmall..extraLarge) |
| Badge | `./badge` | small (6dp dot), large (16dp count) · max cap |
| Checkbox | `./checkbox` | — |
| Radio | `./radio` | — |
| Switch | `./switch` | — |
| Slider | `./slider` | continuous, discrete (stepped), range, centered origin |
| Progress | `./progress` | linear, circular · determinate, indeterminate |
| LoadingIndicator | `./loading-indicator` | contained, uncontained · determinate, indeterminate |
| Skeleton | `./skeleton` | rounded, circle, rectangle · pulsing placeholder |
| TextField | `./text-field` | filled, outlined |
| SearchBar | `./search-bar` | MD3 search bar · clear button · trailing actions or avatar |
| SearchView | `./search-view` | auto, fullscreen, docked · opens from a search bar · focus trap |
| Layout | `./layout` | Layout, Box, Row, Column, Container, Grid |
| Dialog | `./dialog` | basic, fullscreen · Icon / Title / Content / Actions slots |
| Divider | `./divider` | horizontal, vertical · optional leading/trailing insets |
| List | `./list` | List, ListItem, ListDivider (alias of Divider) |
| Portal | `./portal` | Portal, PortalHost |
| Snackbar | `./snackbar` | SnackbarProvider + useSnackbar() — imperative queue |
| Menu | `./menu` | Menu, Menu.Item · self-managing or controlled · anchored with collision flipping |
| Tooltip | `./tooltip` | plain, rich · hover or long press · anchored with collision flipping |
| BottomSheet | `./bottom-sheet` | modal, standard · snap points · velocity-based settle · drag-to-dismiss |
| SideSheet | `./side-sheet` | modal, standard · headline, back and close buttons · actions · start or end edge · detached |
| Tabs | `./tabs` | primary, secondary · fixed or scrollable · sliding active indicator |
| NavigationBar | `./navigation-bar` | 3–5 destinations · label visibility always / selected / never |
| NavigationRail | `./navigation-rail` | top, center, bottom alignment · optional header · indicator pill |
| NavigationDrawer | `./navigation-drawer` | modal, standard · sections, headlines, badges, dividers |
| BottomAppBar | `./bottom-app-bar` | up to 4 icon actions · flat secondary FAB · insetBottom |
| KeyboardAvoidingWrapper | `./keyboard-avoiding-wrapper` | — |

## Quick examples

```tsx
import { Button } from '@rootnative/material3/button'
import { TextField } from '@rootnative/material3/text-field'
import { Card } from '@rootnative/material3/card'
import { Typography } from '@rootnative/material3/typography'
import { Row, Column } from '@rootnative/material3/layout'

// Button with icon
<Button variant="filled" leadingIcon="plus" onPress={handleCreate}>Create</Button>

// Text field
<TextField label="Email" variant="outlined" value={email} onChangeText={setEmail} />

// Card
<Card variant="elevated" onPress={handlePress}>
  <Typography variant="titleMedium">Card Title</Typography>
</Card>

// Layout
<Column gap="md">
  <Row gap="sm" align="center">
    <Button variant="filled">Save</Button>
    <Button variant="outlined">Cancel</Button>
  </Row>
</Column>
```

## Override pattern

All interactive components support a 3-tier override system (theme → variant → props):

- `containerColor`: the background color (the component derives the state-layer colors from it)
- `contentColor`: the content (label + icons) color
- `labelStyle`: the text style only (it doesn't affect the icons)
- `style`: the root container style

```tsx
<Button containerColor="#006A6A" contentColor="#FFFFFF">Custom</Button>
```

## Icons

Every icon prop (`leadingIcon`, `trailingIcon`, `icon`, …) accepts an `IconSource`, in one of three forms:

- **String name** (`"check"`): resolves through the `iconResolver` of the theme. Pass `mdiResolver` from `@rootnative/material3/mdi` for [MaterialDesignIcons](https://pictogrammers.com/library/mdi/), or your own resolver. Without a resolver, a string name renders nothing and logs one warning.
- **ReactElement** (`<Check size={18} color="#fff" />`): a one-off icon from any library. You control the size and the color.
- **Render function** (`({ size, color }) => <Check ... />`): receives the resolved size and color of the component.

To route string names to a different library across the app (Lucide, Phosphor, SF Symbols, custom SVGs), pass an `iconResolver` to `ThemeProvider`. The built-in adapters live in [`@rootnative/icons`](https://www.npmjs.com/package/@rootnative/icons); see the [icons guide](https://rootnative.org/ui/icons/).

## Docs

Full API reference: https://rootnative.org/ui/

LLM-optimized reference: https://rootnative.org/ui/llms-full.txt. Or read `node_modules/@rootnative/material3/llms.txt` for the exact installed version.

## License

MIT
