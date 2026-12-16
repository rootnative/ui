---
description: Root Native UI and React Native Paper compared. Where each library is the better choice, and the Root Native UI name of each Paper component.
---

# Root Native UI vs React Native Paper

[React Native Paper](https://github.com/callstack/react-native-paper) and Root Native UI both give you Material Design 3 components for React Native. This page tells you where each library is the better choice. Then it gives the Root Native UI name of each Paper component.

The facts about Paper on this page come from its current stable release.

## What both libraries do

- An MD3 theme, light and dark
- iOS, Android, and the web through react-native-web
- Expo Go, with no custom dev client
- Right-to-left layouts
- Animations that obey the reduce-motion setting of the OS
- The MIT license

## When Paper is the better choice

- **Your app can't move to the newest React Native.** Paper accepts each React Native version. Root Native UI supports one React Native version at a time: the version of the current Expo SDK.
- **You need a component that Root Native UI doesn't have:** a data table, a banner, a list item that expands (an accordion), or a FAB group (a speed dial).
- **You want a long history and a large community.** Root Native UI is younger, and its API can still change. [API stability](./api-stability) tells you what stays the same.
- **You want fewer dependencies.** Paper needs only `react-native-safe-area-context`. Root Native UI also needs `react-native-svg` and `@rootnative/inertia`, and Reanimated for most components. See [Installation](./installation).
- **Your app uses Material Design 2.** Paper has an MD2 theme too. The components of Root Native UI follow MD3 only.

## When Root Native UI is the better choice

- **You want the MD3 Expressive components.** For example, the shape-morphing [LoadingIndicator](./components/loading-indicator), [ButtonGroup](./components/button-group), [SplitButton](./components/split-button), and [Toolbar](./components/toolbar). The stable release of Paper has no Expressive components.
- **You need a component that Paper doesn't have:** [Tabs](./components/tabs), [Slider](./components/slider), [BottomSheet](./components/bottom-sheet), [SideSheet](./components/side-sheet), [Carousel](./components/carousel), [SearchView](./components/search-view), [Skeleton](./components/skeleton), or the layout components ([Box](./components/box), [Row](./components/row), [Column](./components/column), [Grid](./components/grid), [Container](./components/container)).
- **You make your theme from a brand color.** `createMaterialTheme` makes the full MD3 light and dark themes from one seed color, in your app. Paper has no seed-color function. See [Theming](./theming#generate-a-theme-from-a-seed-color).
- **You have your own design system.** The theme engine also holds the tokens of your design system, for your own components. The library components keep the MD3 roles. See [Custom design systems](./theming#custom-design-systems).
- **Your app already animates with Reanimated.** Root Native UI animates each component with Reanimated, through `@rootnative/inertia`. Paper uses the `Animated` API of React Native.
- **You want the component source in your project.** `npx rootnative add button` copies the source files of Button into your project, and you can change them. Paper comes as one npm package. See [CLI](./cli).

## Component names

| React Native Paper | Root Native UI |
| --- | --- |
| `ActivityIndicator` | `CircularProgress` in [Progress](./components/progress), or [LoadingIndicator](./components/loading-indicator) |
| `Appbar` | [AppBar](./components/appbar). For a bar at the bottom, use [BottomAppBar](./components/bottom-app-bar). |
| `Avatar` | [Avatar](./components/avatar) |
| `Badge` | [Badge](./components/badge) |
| `Banner` | None |
| `BottomNavigation` | [NavigationBar](./components/navigation-bar). It shows the bar only: your router shows the screens. |
| `Button` | [Button](./components/button) |
| `Card` | [Card](./components/card) |
| `Checkbox` | [Checkbox](./components/checkbox) |
| `Chip` | [Chip](./components/chip) |
| `DataTable` | None |
| `Dialog` | [Dialog](./components/dialog) |
| `Divider` | [Divider](./components/divider) |
| `Drawer.Item`, `Drawer.Section` | [NavigationDrawer](./components/navigation-drawer) |
| `Drawer.CollapsedItem` | [NavigationRail](./components/navigation-rail) |
| `FAB`, `AnimatedFAB` | [FAB](./components/fab). Give it a `label` for an extended FAB. |
| `FAB.Group` | None |
| `HelperText` | The `supportingText` and `errorText` props of [TextField](./components/text-field) |
| `Icon` | [Icon](./components/icon) |
| `IconButton` | [IconButton](./components/icon-button) |
| `List.Item` | `ListItem` in [List](./components/list) |
| `List.Section`, `List.Subheader` | `List` with its `headline` prop, in [List](./components/list) |
| `List.Accordion` | None |
| `Menu` | [Menu](./components/menu) |
| `Modal` | [Dialog](./components/dialog), [BottomSheet](./components/bottom-sheet), or [Portal](./components/portal) |
| `Portal` | [Portal](./components/portal) |
| `ProgressBar` | `LinearProgress` in [Progress](./components/progress) |
| `RadioButton` | [Radio](./components/radio) |
| `Searchbar` | [SearchBar](./components/search-bar). For a full search screen, use [SearchView](./components/search-view). |
| `SegmentedButtons` | [ButtonGroup](./components/button-group) |
| `Snackbar` | [Snackbar](./components/snackbar) |
| `Surface` | [Card](./components/card) |
| `Switch` | [Switch](./components/switch) |
| `Text` | [Typography](./components/typography) |
| `TextInput` | [TextField](./components/text-field) |
| `ToggleButton` | [IconButton](./components/icon-button) with its `selected` prop |
| `Tooltip` | [Tooltip](./components/tooltip) |
| `TouchableRipple` | None. Each component shows its own MD3 state layer. |

## Theme names

| React Native Paper | Root Native UI |
| --- | --- |
| `PaperProvider` | `ThemeProvider` from `@rootnative/core` |
| `MD3LightTheme`, `MD3DarkTheme` | `lightTheme`, `darkTheme` from `@rootnative/core` |
| `useTheme` | `useTheme` from `@rootnative/core` |

See [Theming](./theming) for the provider and the theme tokens.
