---
sidebar_position: 11
description: What Root Native promises to keep working and what it does not, stated rather than left to be inferred.
---

# API stability

This page states what Root Native promises to keep working, and what it doesn't.

Versions follow modified semver: a breaking change bumps the middle digit
(`0.1.0`), and fixes and additions bump the last digit (`0.0.2`).

## What carries the semver promise

Everything that you can reach through the declared `exports` of a package:

| Package | Covered |
|---|---|
| `@rootnative/core` | `.`, `./create-theme`, `./static-export` and `./portal` |
| `@rootnative/material3` | the root barrel, each component subpath, `./theme`, `./create-theme`, `./dynamic-color` and `./mdi` |
| `@rootnative/components` | the same entries as `@rootnative/material3` |
| `@rootnative/icons` | `.` |
| `@rootnative/cli` | command names, their flags, and the shape of `rootnative.json` |

Two entries resolve and aren't covered: `@rootnative/core/material` and
`@rootnative/core/material/create-theme`. They hold the Material Design 3 themes
for the component packages, and they can go away in any release. Import the
themes from `@rootnative/material3/theme`.

The Material Design 3 names in the root of `@rootnative/core` are deprecated:
`lightTheme`, `darkTheme`, `defaultTopAppBarTokens`, `applyRoundness`,
`motionTransitions`, and types such as `MaterialTheme` and `Colors`. They still
work, and a later release removes them. In development, each value prints one
warning when your code reads it. Import the same names from
`@rootnative/material3/theme`.

`createMaterialTheme` from `@rootnative/core/create-theme` is deprecated in the
same way. Import it from `@rootnative/material3/create-theme`.

The `@rootnative/dynamic-color` package is deprecated too. Import the same names from
`@rootnative/material3/dynamic-color`.

Two defaults of `@rootnative/core` are Material Design 3 today, and a later
release removes both:

- With no `theme` on a `ThemeProvider` above it, `useTheme()` returns the light
  Material Design 3 theme. In development, it prints one warning when your code
  reads that theme. Pass a `theme` to `ThemeProvider`. The components keep
  their own default.
- `useTheme()` with no type returns `MaterialTheme`. A later release returns
  `BaseTheme`. Write `useTheme<MaterialTheme>()`.

A component that gets a theme of another design system reads its colors and
typography, with the Material Design 3 defaults for the rest. A later release
uses the default theme for every token. Put a Material Design 3 theme
[under the `material` key](./theming.md#use-library-components-with-a-custom-theme)
of your theme.

`npx rootnative doctor` lists each old import and each use of these two defaults
in your project, with the code to write. In a
project that copies components, the themes and their types come from
[your own theme file](./cli.md#the-theme-file).

There is no deep import. The `exports` maps resolve only the subpaths named
above. Nothing under `dist/` or `src/` is addressable, so none of it is API.

The exact set of exported names is in `api-surface.json` at the repo root, and
CI checks it with `pnpm run api:check`. The script reads that file from the
built `.d.ts` files, because the build decides what you can import, not the
intent. An `export *` barrel that re-exports an internal helper by accident is
a real widening, and the snapshot makes it visible.

## React Native props pass through

Every component extends the React Native props of the element it renders:
`ViewProps`, or `PressableProps` for the interactive ones. It forwards each
prop that it doesn't consume to its root node. So `onLayout`, `nativeID`,
`hitSlop`, `testID`, `collapsable` and the rest work everywhere, and you don't
have to check each component.

Two components don't, on purpose, because they render no node of their own:

- **`Portal`** teleports its children into the overlay layer of a host. Style
  the host, or the content you teleport.
- **`SnackbarProvider`** is a provider plus an imperative host. Its `style` prop
  targets the snackbar surface.

Where "root node" is not obvious, it is the node you would expect to address:
the surface for overlays (`Dialog`, `Menu`, `Tooltip`, `BottomSheet`,
`NavigationDrawer`, `SideSheet`, not their scrims), the row for `Tabs` /
`NavigationBar` / `ButtonGroup`, the rail for `NavigationRail`, and the overlay
layer for a named `PortalHost`.

## Where `style` lands

`style` reaches the node that you would place in a layout. The rule has
three cases, and each one is part of the promise:

| Component | Where `style` lands |
|---|---|
| A component in the flow of its parent | The outer node, which the parent lays out |
| `Button`, `IconButton`, `FAB`, `Chip`, `Switch`, and `Card` with `onPress` | The layout keys go to the outer node. Each other key goes to the pressable |
| An overlay: `Dialog`, `Menu`, `Tooltip`, `BottomSheet`, `SearchView`, and the modal `NavigationDrawer` and `SideSheet` | The surface. The component positions an overlay, so no parent lays it out |

The components in the second row put the pressable in an outer view, with
the focus ring and the shadow beside it. So the keys that place or size the
component go to the outer view: `flex`, `flexGrow`, `flexShrink`,
`flexBasis`, `alignSelf`, `width`, each margin, `position` with its offsets,
and `zIndex`. `minWidth` and `maxWidth` go with `width`, and stay on the
pressable when you set them alone. Each other key, such as `backgroundColor`
or `borderRadius`, stays on the pressable. The React Native props (`testID`,
`nativeID`, `onLayout`) go to the pressable too.

Two notes:

- **`TextField` and `SearchBar`** take the props of a text input, and they
  forward those props to the input. `style` goes to the outer node, which
  is the box around the field.
- **A standard `NavigationDrawer` or `SideSheet`** renders in place, so it
  is a component in the flow, and `style` lands on its outer node.

## Safe-area insets are opt-in, except on BottomSheet

The defaults are not uniform, and that is intentional:

| Component | Prop | Default |
|---|---|---|
| `AppBar` | `insetTop` | `false` |
| `NavigationBar` | `insetBottom` | `false` |
| `BottomAppBar` | `insetBottom` | `false` |
| `BottomSheet` | `insetBottom` | **`true`** |
| `NavigationDrawer` (modal) | `insetTop`, `insetBottom`, `insetSides` | **`true`** |
| `NavigationDrawer` (standard) | `insetTop`, `insetBottom`, `insetSides` | `false` |
| `SideSheet` (modal) | `insetTop`, `insetBottom`, `insetSides` | **`true`** |
| `SideSheet` (standard) | `insetTop`, `insetBottom`, `insetSides` | `false` |

`AppBar` and `NavigationBar` default to off, because an ancestor very often
applies that edge already, and a double inset is the more common bug.
`BottomSheet` defaults to on, because a sheet touches the screen edge by
construction. A sheet that ignores the home indicator is wrong, and no ancestor
could have applied the inset. A modal `NavigationDrawer` or `SideSheet`
defaults to on for the same reason: it spans the full screen height through a
portal. Its `insetSides` pads only the side of the screen edge it sits on. A
standard drawer or side sheet renders in place, so the `Layout` around it owns
the edges, and the insets default to off.

`Layout` is the ancestor that owns the edges. Its default `edges` are
`['left', 'right', 'bottom']`: the side insets are 0 in portrait and keep the
content clear of the notch in landscape, and the top is left to `AppBar`. The
bars (`AppBar`, `NavigationBar`, `BottomAppBar`) pad their content by the side
insets by default (`insetSides`), and inside a `Layout` that pads the sides
they pull their background back through that padding, so a bar at the edge of
a screen stays full-bleed in landscape with no extra prop. A bar nested inside
content passes `insetSides={false}`, and an `AppBar` beside a `NavigationRail`
passes `insetSides="end"`. Pass `edges` to `Layout` to change the
sides per screen. The edges that each component pads are listed under
[Orientation](./responsive.md#orientation).

## What is *not* covered

### Copy-pasted component source

`rootnative add` copies component source into your project. After the copy,
those files are yours. We can't break them, because nothing resolves back to
us. The compatibility mechanism there is `rootnative update`, which diffs the
incoming changes against your copy. Semver does not apply.

This includes the shared internals that the CLI copies with the components.
They are internal to the library, and the CLI flattens them into the directory
of each component on install. Their shape is **not** part of the promise.
Build on the props of the components, not on these files:

each file of `internal/`, such as `useStateLayer.ts`, `useMaterialTheme.ts`,
`useBooleanProgress.ts`, `useFocusTrap.ts` and `useAnchorPosition.ts`, and
the two shared modules `elevation-shadow.ts` and `safe-area.tsx`. The
registry entry of a component
(`registry/components/<name>.json`, the `files` array) records which of them
the component uses. The registry is generated from the source, so it stays
accurate when a component changes.

The [theme file](./cli.md#the-theme-file), `rootnative-theme.ts`, is yours too, and no
command changes it, `rootnative update` included.

The CLI copies a file that more than one component uses into each of them, so
the same hook can exist several times in your project. That is intentional.
Each installed component stays self-contained, with relative imports, so
`rootnative update` can touch one component without a look at what else shares
its internals. For the same reason these files keep their names. When the code
of one moves to your `lib/`, as with `warnOnce.ts` and `pointerEvents.ts`, the
file stays in each component and re-exports it. So a component that you didn't
update still finds it.

### Registry pinning

`rootnative init` pins `registryVersion` in your `rootnative.json` to the
release tag of your `@rootnative/core` (the installed version, or the version
that `init` installs), so `add` and `update` fetch reproducible source. It falls back to `main` when npm is unreachable or
when nobody pushed the tag yet.

A pinned project doesn't get new component source on its own. That's the
point. `rootnative upgrade` moves the pin to the version that it installs, and
it does so before it fetches any component file again.

Without a pin, two people who ran `rootnative add button` a week apart would
get different code. A version can't describe that, so `init` pins one.

## Peer dependency ranges

A peer range can widen in any release. A range that drops a published version
is a breaking change, so it bumps the middle digit. `react-native` and `react`
follow what the supported Expo SDKs ship.

The `@rootnative/core` peer of `components` and `icons` starts at their own
version and stops before the next breaking core version, for example
`~0.0.7`, which is `>=0.0.7 <0.1.0`.

`@rootnative/inertia` is the one peer whose floor moves for correctness, until
its `1.0.0`; see [Motion](./motion.md).
