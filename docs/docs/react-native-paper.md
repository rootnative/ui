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
- **You need a component that Root Native UI doesn't have:** a data table, a banner, or a list item that expands (an accordion).
- **You want a long history and a large community.** Root Native UI is younger, and its API can still change. [API stability](./api-stability.md) tells you what stays the same.
- **You want fewer dependencies.** Paper needs only `react-native-safe-area-context`. Root Native UI also needs `react-native-svg` and `@rootnative/inertia`, and Reanimated for most components. See [Installation](./installation.md).
- **Your app uses Material Design 2.** Paper has an MD2 theme too. The components of Root Native UI follow MD3 only.

## When Root Native UI is the better choice

- **You want the MD3 Expressive components.** For example, the shape-morphing [LoadingIndicator](./components/loading-indicator.mdx), [ButtonGroup](./components/button-group.mdx), [SplitButton](./components/split-button.mdx), and [Toolbar](./components/toolbar.mdx). The stable release of Paper has no Expressive components.
- **You need a component that Paper doesn't have:** [Tabs](./components/tabs.mdx), [Slider](./components/slider.mdx), [BottomSheet](./components/bottom-sheet.mdx), [SideSheet](./components/side-sheet.mdx), [Carousel](./components/carousel.mdx), [SearchView](./components/search-view.mdx), [Skeleton](./components/skeleton.mdx), or the layout components ([Box](./components/box.mdx), [Row](./components/row.mdx), [Column](./components/column.mdx), [Grid](./components/grid.mdx), [Container](./components/container.mdx)).
- **You make your theme from a brand color.** `createMaterialTheme` makes the full MD3 light and dark themes from one seed color, in your app. Paper has no seed-color function. See [Theming](./theming.md#generate-a-theme-from-a-seed-color).
- **You have your own design system.** The theme engine also holds the tokens of your design system, for your own components. The library components keep the MD3 roles. See [Custom design systems](./theming.md#custom-design-systems).
- **Your app already animates with Reanimated.** Root Native UI animates each component with Reanimated, through `@rootnative/inertia`. Paper uses the `Animated` API of React Native.
- **You want the component source in your project.** `npx rootnative add button` copies the source files of Button into your project, and you can change them. Paper comes as one npm package. See [CLI](./cli.md).

## Component names

| React Native Paper | Root Native UI |
| --- | --- |
| `ActivityIndicator` | `CircularProgress` in [Progress](./components/progress.mdx), or [LoadingIndicator](./components/loading-indicator.mdx) |
| `Appbar` | [AppBar](./components/appbar.mdx). For a bar at the bottom, use [BottomAppBar](./components/bottom-app-bar.mdx). |
| `Avatar` | [Avatar](./components/avatar.mdx) |
| `Badge` | [Badge](./components/badge.mdx) |
| `Banner` | None |
| `BottomNavigation` | [NavigationBar](./components/navigation-bar.mdx). It shows the bar only: your router shows the screens. |
| `Button` | [Button](./components/button.mdx) |
| `Card` | [Card](./components/card.mdx) |
| `Checkbox` | [Checkbox](./components/checkbox.mdx) |
| `Chip` | [Chip](./components/chip.mdx) |
| `DataTable` | None |
| `Dialog` | [Dialog](./components/dialog.mdx) |
| `Divider` | [Divider](./components/divider.mdx) |
| `Drawer.Item`, `Drawer.Section` | [NavigationDrawer](./components/navigation-drawer.mdx) |
| `Drawer.CollapsedItem` | [NavigationRail](./components/navigation-rail.mdx) |
| `FAB`, `AnimatedFAB` | [FAB](./components/fab.mdx). Give it a `label` for an extended FAB. |
| `FAB.Group` | [FABMenu](./components/fab-menu.mdx) |
| `HelperText` | The `supportingText` and `errorText` props of [TextField](./components/text-field.mdx) |
| `Icon` | [Icon](./components/icon.mdx) |
| `IconButton` | [IconButton](./components/icon-button.mdx) |
| `List.Item` | `ListItem` in [List](./components/list.mdx) |
| `List.Section`, `List.Subheader` | `List` with its `headline` prop, in [List](./components/list.mdx) |
| `List.Accordion` | None |
| `Menu` | [Menu](./components/menu.mdx) |
| `Modal` | [Dialog](./components/dialog.mdx), [BottomSheet](./components/bottom-sheet.mdx), or [Portal](./components/portal.mdx) |
| `Portal` | [Portal](./components/portal.mdx) |
| `ProgressBar` | `LinearProgress` in [Progress](./components/progress.mdx) |
| `RadioButton` | [Radio](./components/radio.mdx) |
| `Searchbar` | [SearchBar](./components/search-bar.mdx). For a full search screen, use [SearchView](./components/search-view.mdx). |
| `SegmentedButtons` | [ButtonGroup](./components/button-group.mdx) |
| `Snackbar` | [Snackbar](./components/snackbar.mdx) |
| `Surface` | [Card](./components/card.mdx) |
| `Switch` | [Switch](./components/switch.mdx) |
| `Text` | [Typography](./components/typography.mdx) |
| `TextInput` | [TextField](./components/text-field.mdx) |
| `ToggleButton` | [IconButton](./components/icon-button.mdx) with its `selected` prop |
| `Tooltip` | [Tooltip](./components/tooltip.mdx) |
| `TouchableRipple` | None. Each component shows its own MD3 state layer. |

## Theme names

| React Native Paper | Root Native UI |
| --- | --- |
| `PaperProvider` | `ThemeProvider` from `@rootnative/core` |
| `MD3LightTheme`, `MD3DarkTheme` | `lightTheme`, `darkTheme` from `@rootnative/core` |
| `useTheme` | `useTheme` from `@rootnative/core` |

See [Theming](./theming.md) for the provider and the theme tokens.
