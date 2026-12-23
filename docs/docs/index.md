---
slug: /introduction
sidebar_position: 1
description: React Native components in your design. Material Design 3 is the default look, and you can change the theme, one component, or its source code.
---

# Root Native UI

Root Native UI gives you React Native components in your design. Material Design 3 is the default look, not the only one. You can change it at three levels, at any time:

- **The theme**: one brand color makes a full light and dark theme. Set your fonts and corners, or change any color role. See [Theming](./theming.md).
- **One component**: set `containerColor`, `contentColor`, or `style` on one component. The rest of the app keeps the theme. See the [Button props](./components/button.mdx#props).
- **The source code**: `npx rootnative add button` copies the source of a component into your app. You change it as you want, and `npx rootnative update` pulls an update only when you ask. See the [CLI](./cli.md#add).

It runs on iOS, Android, and the web (on `@rootnative/web` or `react-native-web`), on the Expo SDK 57, 58 and 59 runtimes. See [Installation](./installation.md#platforms) for the platform table.

## Features

- A theme engine for any design system: use MD3, make your own, or mix both
- [Material Design 3](https://m3.material.io/) built in, with a light and a dark theme
- A full MD3 theme from one seed color
- Full TypeScript support with strict types
- Accessible by default: each component sets its role, its label, and its state, and each animation obeys the OS [reduce-motion setting](./motion.md#reduced-motion)
- Tree-shakeable, with one subpath export per component
- [Responsive layout hooks](./responsive.md) (`useBreakpoint`, `useBreakpointValue`, `useWindowDimensions`) on the MD3 window size classes

## Get started

- **New project**: [Quick Start](./quick-start.md) makes a ready-to-run Expo app with `npx rootnative create`.
- **Existing project**: [Installation](./installation.md) adds Root Native UI to your React Native or Expo app.
- **Coming from React Native Paper**: [Root Native UI vs React Native Paper](./react-native-paper.md) tells you where each library is the better choice, and gives the name of each component.

## Components

### Layout

| Component | Description |
|-----------|-------------|
| [Box](./components/box.mdx) | A theme-aware View with spacing shorthand props |
| [Row](./components/row.mdx) | A horizontal layout with wrap and invert support |
| [Column](./components/column.mdx) | A vertical layout with invert support |
| [Grid](./components/grid.mdx) | An equal-width multi-column grid |
| [Layout](./components/layout.mdx) | A safe-area wrapper with the theme background |

### Inputs

| Component | Description |
|-----------|-------------|
| [Button](./components/button.mdx) | Actions and choices with one tap |
| [ButtonGroup](./components/button-group.mdx) | Connected buttons with single or multi selection |
| [Checkbox](./components/checkbox.mdx) | Selection controls for multiple choices |
| [Chip](./components/chip.mdx) | Compact elements for filters and selections |
| [FAB](./components/fab.mdx) | A floating action button for the primary action of the screen |
| [FABMenu](./components/fab-menu.mdx) | A FAB that opens a menu of related actions |
| [IconButton](./components/icon-button.mdx) | Icon-only actions |
| [Radio](./components/radio.mdx) | Selection controls for one choice |
| [SearchBar](./components/search-bar.mdx) | An MD3 search bar with a clear button and trailing actions |
| [Slider](./components/slider.mdx) | Selects a value or a range from a continuous track |
| [SplitButton](./components/split-button.mdx) | A main action with a trailing button that opens a menu |
| [Switch](./components/switch.mdx) | Toggle controls for on/off settings |
| [TextField](./components/text-field.mdx) | A text input with labels and validation |

### Data Display

| Component | Description |
|-----------|-------------|
| [Avatar](./components/avatar.mdx) | An image, initials, or an icon that represents a person |
| [Card](./components/card.mdx) | Contained surfaces for related content |
| [Divider](./components/divider.mdx) | A thin horizontal or vertical rule that groups content |
| [Icon](./components/icon.mdx) | Any icon source, rendered through the theme resolver |
| [List](./components/list.mdx) | Vertically arranged items with text and icons |
| [LoadingIndicator](./components/loading-indicator.mdx) | The MD3 Expressive shape-morphing loading indicator |
| [Progress](./components/progress.mdx) | Linear and circular progress indicators (determinate / indeterminate) |
| [Typography](./components/typography.mdx) | Text in the MD3 type scale |

### Surfaces

| Component | Description |
|-----------|-------------|
| [AppBar](./components/appbar.mdx) | Top navigation with a title and actions |
| [BottomAppBar](./components/bottom-app-bar.mdx) | An 80dp bottom bar with icon actions and a flat FAB |
| [BottomSheet](./components/bottom-sheet.mdx) | Draggable modal and standard sheets with snap points |
| [Dialog](./components/dialog.mdx) | Basic and full-screen modal dialogs |
| [KeyboardAvoidingWrapper](./components/keyboard-avoiding-wrapper.mdx) | Keeps inputs visible when the keyboard opens |
| [Menu](./components/menu.mdx) | Anchored dropdown menus that flip and shift to stay on screen |
| [Portal](./components/portal.mdx) | Renders content above the rest of the tree |
| [SideSheet](./components/side-sheet.mdx) | Modal and standard sheets at the side, with a headline and actions |
| [Snackbar](./components/snackbar.mdx) | Queued transient messages with an optional action |
| [Tooltip](./components/tooltip.mdx) | Plain and rich tooltips on hover or a long press |

### Navigation

| Component | Description |
|-----------|-------------|
| [Tabs](./components/tabs.mdx) | Primary and secondary tab rows, fixed or scrollable |
| [NavigationBar](./components/navigation-bar.mdx) | An 80dp bottom destination bar with an animated indicator pill |
| [NavigationRail](./components/navigation-rail.mdx) | An 80dp side rail of destinations with an optional menu and FAB header |
| [NavigationDrawer](./components/navigation-drawer.mdx) | A modal or standard side panel of destinations with sections and badges |
