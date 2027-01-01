# Changelog

All `@rootnative/*` packages (`core`, `material3`, `components`, `icons`,
`cli`, and the `rootnative` binary) release together with a synced version,
so this is a single changelog for the repo.

Versions follow modified semver: a breaking change bumps the middle digit
(`0.1.0`), and fixes and additions bump the last digit (`0.0.2`).

When a release deprecates a name, your editor marks it. A deprecated
function or object also prints one warning in development mode.

## 0.3.1 — 2027-01-02

**With this release, you register the type of your theme one time, and
`useTheme()` needs no type at each call. The new `doctor --fix` makes most
changes of an update to `0.3.x` for you.** No breaking changes. The
`@rootnative/core` peer of `material3` and `icons` is now `~0.3.1`, so update
the packages together:

```bash
npm install @rootnative/core@~0.3.1 @rootnative/material3@~0.3.1
```

If you use `@rootnative/icons` or `@rootnative/components`, add them with
`@~0.3.1` too. If you copy the components with the CLI, run
`npx rootnative@latest upgrade --all` instead. It replaces the copied files, so
commit your own changes to them first.

- **New: `Register` in `@rootnative/core`, for the type of your theme.** Add a
  `theme` key to it in one file of your app, for example `rootnative.d.ts`:

  ```ts
  import type { MaterialTheme } from '@rootnative/material3/theme'

  declare module '@rootnative/core' {
    interface Register {
      theme: MaterialTheme
    }
  }
  ```

  Then `useTheme()` with no type parameter returns that type in each file. A
  type parameter still wins, and without a registration `useTheme()` returns
  `BaseTheme` as before. `RegisteredTheme` is the type that the app registered.
  See
  [Register the type of your theme](https://rootnative.org/ui/theming/#register-the-type-of-your-theme).

- **New: the templates of `rootnative create` register the theme type.** A new
  project has a `rootnative.d.ts`, and its screens call `useTheme()` with no type.
  Write `npx rootnative@latest create`: an older CLI doesn't copy the file.

- **New: `doctor --fix` makes the changes of an update to `0.3.x`.** It
  changes each import of a name that moved to `@rootnative/material3`, and each
  import from `@rootnative/components` after you uninstall that package. It
  also adds `rootnative.d.ts`. Commit your work first, and read the changes
  with `git diff`. It adds no `theme` to a `ThemeProvider`, and it leaves a
  copied component to `upgrade --all`:

  ```bash
  npx rootnative@latest doctor --fix
  ```

- **Changed: `doctor` counts the `useTheme()` calls with no type, and prints
  the one file that registers the type.** Before, it listed each call and told
  you to write the type there. An app that registers its type gets no such
  line, and the total has only the lines that you must change.

- **Changed: `doctor` finds a moved name that your code reads from a namespace
  import,** such as `core.lightTheme` after `import * as core from
  '@rootnative/core'`. Before, it passed while the type check failed. For a
  `ThemeProvider` with no `theme`, it now says that the old default was the
  light theme.

- **New: the notes for AI tools name `doctor --fix`.** The `CLAUDE.md` of a new
  project, the pointer of `rootnative init` and `llms.txt` tell an agent to run
  it after an update, and then the type check.

## 0.3.0 — 2027-01-01

**Everything for Material Design 3 is now in one package,
`@rootnative/material3`.** `@rootnative/core` is the theme engine for any
design system, and it has no theme of its own. This release has breaking
changes, and most apps change only some imports and types. The components
keep their props, their subpaths and their look.

First uninstall the two old packages. Their `0.2.x` versions need the old
core, and `@rootnative/material3` has everything from both. Then update the
packages together:

```bash
npm uninstall @rootnative/components @rootnative/dynamic-color
npm install @rootnative/core@~0.3.0 @rootnative/material3@~0.3.0
```

If you use `@rootnative/icons`, add `@rootnative/icons@~0.3.0`. To keep your
imports from `@rootnative/components`, don't uninstall it, and add
`@rootnative/components@~0.3.0` to the install.

If you copy the components with the CLI, run
`npx rootnative@latest upgrade --latest --all` instead. It replaces the copied
files, so commit your own changes to them first. Write `@latest`: an older
CLI writes a theme import that doesn't work in your project.

Then run `npx rootnative@latest doctor`. It lists each line that you must
change, with the new import. The guide has each step:
[Upgrade to 0.3.0](https://rootnative.org/ui/upgrade-0-3/).

- **Breaking: `@rootnative/core` has no Material Design 3 name.** Import
  `lightTheme`, `darkTheme`, `defaultTopAppBarTokens`, `applyRoundness`,
  `motionTransitions`, and types such as `MaterialTheme` and `Colors`, from
  `@rootnative/material3/theme`. `0.2.4` deprecated the old imports.

- **Breaking: `@rootnative/core/create-theme` is gone.** Import
  `createMaterialTheme` from `@rootnative/material3/create-theme`.

- **Breaking: `@rootnative/dynamic-color` has no `0.3.0`.** Import the same
  names from `@rootnative/material3/dynamic-color`, and uninstall the old
  package.

- **Breaking: `useTheme()` returns a theme with no tokens when no
  `ThemeProvider` above it has a `theme`.** Before, it returned the light
  Material Design 3 theme. Write `<ThemeProvider theme={lightTheme}>`, or pass
  a `{ light, dark }` pair. The components keep their own default theme, so an
  app that never calls `useTheme` can leave `theme` out.

- **Breaking: `useTheme()` with no type returns `BaseTheme`.** Before, it
  returned `MaterialTheme`. Write `useTheme<MaterialTheme>()`.

- **Breaking: a component ignores each token of a theme that isn't a Material
  Design 3 theme.** Before, it took a color or a text style with the same name,
  such as `primary`. Put a Material Design 3 theme under the `material` key of
  your theme. See
  [Use library components with a custom theme](https://rootnative.org/ui/theming/#use-library-components-with-a-custom-theme).

- **Breaking: `@rootnative/components` needs `@rootnative/material3`.** The
  code of the components is there now, and `@rootnative/components` exports the
  same names again. npm and pnpm install it for you. With Yarn classic, add it
  by hand.

- **Changed: a nested `ThemeProvider` with no `theme` keeps the named
  transitions from above.** Before, it set them back to the default ones.

- **New: `ThemeProvider` tells you when an old import gives it no theme.** An
  app that skipped `0.2.4` passes `undefined`, because `lightTheme` is no longer
  in `@rootnative/core`. For a `{ light, dark }` pair, the provider stops with
  an error that names the new import and the guide. For a single theme, it
  prints a warning in development.

- **New: `rootnative doctor` fails for an import that `0.3.0` removed.** It also
  lists each import from `@rootnative/components` in a project that no longer
  has that package. And it finds a theme import that an older CLI wrote into a
  copied component, and prints the command that repairs it. `rootnative
  upgrade` tells you to run `doctor` when it moves your project to a new line.
  In a project with an older core, `doctor` links the upgrade guide.

- **New: `rootnative doctor` fails when the versions of the packages don't fit
  each other.** An update of only one package, or a package manager that
  installs no peers, leaves such a mix. `doctor` names each package and prints
  the command that puts them on one line. Each install command of `doctor` for
  a `@rootnative` package now has the version that fits your core.

- **New: `rootnative upgrade` works in a project with no `rootnative.json`,
  and moves each package together.** `@rootnative/material3`,
  `@rootnative/components` and `@rootnative/icons` move with
  `@rootnative/core`, and `upgrade` installs `@rootnative/material3` when a
  package needs it. So `npx rootnative@latest upgrade --latest` updates an app
  that installs the packages from npm.

- **New: `rootnative doctor` prints the total of the lines and files that it
  lists.** With a core older than `0.2.4`, it now gives the same lists as a
  preview, so you know the size of the work before you update.

- **Fix: `rootnative doctor` says `upgrade --all`, not `update --all`.** In a
  project that pinned an older registry, `update --all` wrote the same old
  files again.

- **Fix: `doctor` no longer warns about a `ThemeProvider` with no `theme` in an
  app that never calls `useTheme`.**

- **Fix: a new app from `rootnative create` gets no warning from `doctor`.** The
  templates now write `useTheme<MaterialTheme>()`.

## 0.2.4 — 2026-12-31

**This release adds `@rootnative/material3`: everything for Material
Design 3 in one package.** It has the components, the themes,
`createMaterialTheme` and the Material You colors. The old imports of the
themes still work, and they now print a warning in development. No breaking
changes. Update the packages together:

```bash
npm install @rootnative/core@~0.2.4 @rootnative/components@~0.2.4 @rootnative/material3@~0.2.4
```

If you use `@rootnative/icons`, add `@rootnative/icons@~0.2.4`. If you copy
the components with the CLI, run `npx rootnative@latest upgrade --all`
instead. It replaces the copied files, so commit your own changes to them
first.

Then run `npx rootnative@latest doctor`. It lists each old import in your
project, with the new one:

| Old import | New import |
| --- | --- |
| `lightTheme`, `darkTheme`, `applyRoundness`, `MaterialTheme` and the other MD3 names from `@rootnative/core` | `@rootnative/material3/theme` |
| `createMaterialTheme` from `@rootnative/core/create-theme` | `@rootnative/material3/create-theme` |
| `useDynamicTheme` and the other names from `@rootnative/dynamic-color` | `@rootnative/material3/dynamic-color` |

`ThemeProvider`, `useTheme` and `defineTheme` stay in `@rootnative/core`.

**A later release has breaking changes.** Nothing breaks in this one, and you
can change your code now:

| What a later release breaks | What to do now |
| --- | --- |
| The old imports in the table above stop working | Use the new imports |
| `useTheme()` gives no Material Design 3 theme when your app passes no `theme` to `ThemeProvider` | Write `<ThemeProvider theme={lightTheme}>`, or pass a `{ light, dark }` pair |
| `useTheme()` with no type returns `BaseTheme`, so `theme.spacing.md` gives a type error | Write `useTheme<MaterialTheme>()` |
| The components ignore the colors and the typography of a theme that isn't a Material Design 3 theme | Put a Material Design 3 theme under the `material` key of your theme |
| The code of the components moves to `@rootnative/material3`. `@rootnative/components` stays, and re-exports it | Install `@rootnative/material3`, and import the components from it |

`doctor` lists the first three. The components keep their default theme, so an
app that never calls `useTheme` can leave `theme` out.

- **Deprecated: the Material Design 3 names in the root of
  `@rootnative/core`.** These are `lightTheme`, `darkTheme`,
  `defaultTopAppBarTokens`, `applyRoundness`, `motionTransitions`, and types
  such as `MaterialTheme` and `Colors`. Your editor marks each name. In
  development, each value prints one warning when your code reads it. A later
  release removes them.

- **Deprecated: `createMaterialTheme` from `@rootnative/core/create-theme`.**
  It works in the same way, and it prints one warning in development. A later
  release removes it.

- **Deprecated: the `@rootnative/dynamic-color` package.** Its functions
  print one warning each in development. A later release removes the package.

- **Deprecated: the default theme of `useTheme`.** With no `theme` on a
  `ThemeProvider` above it, `useTheme()` returns the light Material Design 3
  theme. In development, it now prints one warning when your code reads that
  theme. A later release removes the default.

- **New: `@rootnative/material3`.** It exports the components of
  `@rootnative/components` from the same subpaths, such as
  `@rootnative/material3/button`. `@rootnative/components` is a required peer
  of it, because it still has the code. Imports from `@rootnative/components`
  work as before, with no warning. For a new app, use
  `@rootnative/material3`.

- **New: the CLI copies the Material Design 3 theme into your project,** as
  `rootnative-theme.ts` in your `lib` folder. The file is yours to edit:
  `add` and `update` write it only when you have none. See
  [The theme file](https://rootnative.org/ui/cli/#the-theme-file).

- **New: `rootnative doctor` lists each deprecated import,** with the file,
  the line and the new import. It also lists each `ThemeProvider` with no
  `theme`, and each `useTheme()` with no type.

- **Changed: `rootnative create` makes an app that imports
  `@rootnative/material3`.**

- **Changed: each warning of the components starts with `[rootnative]`.**
  Before, some started with `[@rootnative/components]`. If you filter the
  console by that text, change your filter.

## 0.2.3 — 2026-12-30

**This release adds the segmented list of Material 3 Expressive, and
selected rows, to `List`.** It also fixes `Slider`, `Snackbar`, `Chip` and
the CLI. No breaking changes. The `@rootnative/core` peer of `components`
and `icons` is now `~0.2.3`, so update the packages together:

```bash
npm install @rootnative/core@~0.2.3 @rootnative/components@~0.2.3
```

If you use `@rootnative/icons`, add `@rootnative/icons@~0.2.3`. If you copy
the components with the CLI, run `npx rootnative@latest upgrade --all`
instead. It replaces the copied files, so commit your own changes to them
first.

- **New: `variant="segmented"` on `List`.** Each row is a surface of its
  own, with a 2 dp gap. The first and the last row have larger outer
  corners, and the corners of a row move on press, hover and keyboard
  focus. `containerColor` on `List` sets the color of the rows. The standard
  list stays the default. See
  [Segmented list](https://rootnative.org/ui/components/list/#segmented-list).

- **New: `selected` and `checked` on `ListItem`.** A row with `onPress` and
  `selected` is one choice of a group, and a row with `checked` is one of
  many choices. The row gets the selected colors, the role and the state
  for screen readers. An `Icon` in the row takes the content color of the
  row. See
  [Selected items](https://rootnative.org/ui/components/list/#selected-items).

- **New: `List.ItemContainer`, for a row with content of your own.** It
  gives the row its place in a segmented list, and leaves the press to the
  content, such as a `Slider`. It's also exported as `ListItemContainer`.

- **New: `getListItemPosition(index, count)` and `SEGMENTED_LIST_GAP`,** for
  segmented rows in a `FlatList`. Pass the result to `position` on
  `ListItem`.

- **New: the `theme`, `create-theme` and `dynamic-color` subpaths of
  `@rootnative/components`.** They export the MD3 themes,
  `createMaterialTheme` and `useDynamicTheme`. The same names in
  `@rootnative/core` and in `@rootnative/dynamic-color` still work.
  `dynamic-color` needs `@expo/ui`, so `expo` and `@expo/ui` are now
  optional peers of `components`.

- **Fix: the content of a disabled `ListItem` sits in the middle of its
  row.** Before, a leading icon sat at the top.

- **Fix: `Slider` with a decimal `step`.** The step values have no float
  error, and the default value label shows the decimals of the step. The
  slider also keeps the value of its parent when the parent rejects a
  change.

- **Fix: `onDismiss` of a snackbar can show, hide or clear another
  snackbar.**

- **Fix: the close button of a `Chip` has a name when the label comes in
  parts,** such as a text and a number.

- **Fix: a theme pair that you write inline in `ThemeProvider` no longer
  renders each reader of the theme mode again.**

- **Fix: the CLI exits with 1 when a command fails,** so a script or a CI
  job stops there. `update` has a `--yes` flag.

- **Fix: `rootnative add` installs versions that the library supports,**
  keeps a util file that you changed, and puts the files where the `paths`
  of your `tsconfig.json` send the alias.

- **Fix: `rootnative create` downloads the template before it changes a
  file.** A download now stops after 30 seconds, and the error names the
  URL.

- **Fix: `rootnative doctor` checks only the peers that your project
  loads.**

## 0.2.2 — 2026-12-27

**This release adds Material You dynamic color for Android, in the new
`@rootnative/dynamic-color` package.** It also fixes the overlays in Expo
Snack. No breaking changes. The `@rootnative/core` peer of `components` and
`icons` is now `~0.2.2`, so update the packages together:

```bash
npm install @rootnative/core@~0.2.2 @rootnative/components@~0.2.2
```

If you use `@rootnative/icons`, add `@rootnative/icons@~0.2.2`. If you copy
the components with the CLI, run `npx rootnative@latest upgrade --all`
instead. It replaces the copied files, so commit your own changes to them
first.

- **New: `@rootnative/dynamic-color`, an optional package.** On Android 12
  and later, `useDynamicTheme` gives your light and dark themes the system
  color palette: the colors that Android makes from the wallpaper, or that
  the user picks in Settings. Your themes stay as they are on iOS, on the
  web and on an earlier Android. It works in Expo Go, and it needs
  `@expo/ui`:

  ```bash
  npm install @rootnative/dynamic-color
  npx expo install @expo/ui
  ```

  See [Dynamic color](https://rootnative.org/ui/theming/#dynamic-color). An
  app with Expo Router also needs
  [Bundle size with Expo Router](https://rootnative.org/ui/theming/#bundle-size-with-expo-router).

- **Fix: the overlays of the components show in Expo Snack.** Snack packs a
  second copy of `@rootnative/core` for an import of
  `@rootnative/core/portal`, so a `Dialog`, a `Menu` or a sheet of 0.2.1
  found no overlay layer there. The components now import the layer from
  the root of `core`.

- **New: the root of `@rootnative/core` exports `Portal`, `PortalHost`,
  `PortalContext`, `PORTAL_LAYERS` and `DEFAULT_PORTAL_HOST`.**
  `@rootnative/core/portal` still has them.

## 0.2.1 — 2026-12-26

**The library components now work next to a design system of your own, in
one theme.** This release also fixes the first frame of `AppBar`, and a CLI
bug that broke installed components. No breaking changes. The
`@rootnative/core` peer of `components` and `icons` is now `~0.2.1`, so
update the packages together:

```bash
npm install @rootnative/core@~0.2.1 @rootnative/components@~0.2.1
```

If you use `@rootnative/icons`, add `@rootnative/icons@~0.2.1`. If you copy
the components with the CLI, run `npx rootnative@latest upgrade --all`
instead. It replaces the copied files, so commit your own changes to them
first.

- **New: the `material` key of a custom theme.** Put an MD3 theme under
  `material`, and the library components read it. Your own components read
  the root of the theme. Before, you needed a second `ThemeProvider` around
  the library components. See
  [Use library components with a custom theme](https://rootnative.org/ui/theming/#use-library-components-with-a-custom-theme).

- **Fix: under a theme with no MD3 tokens, a library component follows dark
  mode.** It uses the default MD3 theme for each token that your theme
  doesn't have. Before, that was always the light theme, also on a dark
  screen.

- **Fix: under such a theme, the library components keep the MD3 motion.**
  `ThemeProvider` now registers the MD3 transition names for each theme.
  Before, the components moved with a default spring, and the console showed
  a warning for each name. A name that you register yourself in a
  `MotionConfig` still wins.

- **New: `useThemeScheme` in `core`.** It returns `'light'` or `'dark'`, or
  `null` when the provider has a single theme. `useThemeMode` throws in that
  case. See
  [Theming](https://rootnative.org/ui/theming/#letting-the-user-choose).

- **New: `@rootnative/core/portal`.** It holds the overlay layer of the
  library, for a package or an app that doesn't use
  `@rootnative/components`. With `components`, import `Portal` and
  `PortalHost` from there, as before.

- **Fix: the title of `AppBar` no longer covers the back button on the first
  frame.** The bar measures its buttons after the first frame, and until
  then the title started at the edge of the bar.

- **Fix: `rootnative add` and `rootnative update` keep the helpers of the
  components that you already have.** Before, `add icon` after `add button`
  removed exports from `rootnative-utils.ts`, and `Button` no longer
  compiled. If this happened to your project, the next `add` or `update`
  repairs the file.

- **Fix: a project with copied components type-checks faster.** One line in
  the copied `AnimatedPressable.ts` took TypeScript about a minute, and most
  interactive components have a copy. `upgrade --all` replaces it.

## 0.2.0 — 2026-12-23

**This release adds `FABMenu`, and gives `FAB` the sizes of MD3
Expressive.** It has three breaking changes: two in the sizes of `FAB`, and
one in the `@rootnative/inertia` range. The `@rootnative/core` peer of
`components` and `icons` is now `~0.2.0`, so update all the packages
together:

```bash
npm install @rootnative/core@~0.2.0 @rootnative/components@~0.2.0 @rootnative/inertia@~0.1.0
```

If you use `@rootnative/icons`, add `@rootnative/icons@~0.2.0`. If you copy
the components with the CLI, run
`npx rootnative@latest upgrade --latest --all` instead. It replaces the
copied files, so commit your own changes to them first.

- **Breaking: `size="medium"` on `FAB` is the 80dp Medium FAB.** It was
  56dp. The icon is 28dp, and the corner is 20dp. To keep 56dp, pass
  `size="baseline"` or no `size`. `FAB_SIZES.medium` is now 80, and
  `FAB_ICON_SIZES.medium` is 28: read `FAB_SIZES.baseline` and
  `FAB_ICON_SIZES.baseline` for the 56dp FAB. The development warning on
  `size="medium"` from 0.1.6 is gone.

- **Breaking: an extended FAB follows `size`.** Before, it ignored `size`
  and was always 56dp high. Now `medium` is 80dp high with a `titleLarge`
  label, and `large` is 96dp high with a `headlineSmall` label. `small` and
  `baseline` stay at 56dp. To keep 56dp, remove `size` from the extended
  FAB. See [FAB](https://rootnative.org/ui/components/fab/#extended).

- **Breaking: `@rootnative/inertia` 0.0.x is no longer supported.** The
  peer range is now `~0.1.0`. Update inertia and each of its adapters, such
  as `@rootnative/inertia-svg`, at the same time:
  `npm install @rootnative/inertia@~0.1.0`. If you use `MotionPath`, read
  the [0.1.0 notes of `inertia-svg`](https://github.com/rootnative/inertia/blob/main/packages/svg/CHANGELOG.md)
  first: a path with no `fill` changes its color. The
  [installation page](https://rootnative.org/ui/installation/#inertia-versions)
  has a table of the versions that work together.

- **New: `FABMenu`, the FAB menu of MD3 Expressive.** A FAB opens a menu of
  two to six related actions, and changes to a close button. It has three
  color variants and three sizes. It works controlled or uncontrolled.
  Escape on the web and the back button on Android close it. See
  [FAB Menu](https://rootnative.org/ui/components/fab-menu/).

- **`rootnative upgrade` moves `@rootnative/inertia` too.** When the new
  version needs another inertia, the same install updates inertia and its
  adapters. Before, `upgrade` only printed the new range. When inertia is
  missing, `upgrade` now installs a version that `core` accepts, not the
  latest one.

- **`rootnative doctor` fails when `@rootnative/inertia` is outside the
  range of your `@rootnative/core`.** It prints the install command that
  fixes it. Before, it passed any version.

## 0.1.6 — 2026-12-23

**This release adds the collapsed state of the extended FAB, and the
`baseline` FAB size.** No breaking changes.

- **An extended FAB collapses to its icon with `expanded={false}`.** It
  becomes a 56dp FAB. The width and the label animate, and the label stays
  the accessible name. Use it to collapse the FAB while the user scrolls a
  list. See
  [FAB](https://rootnative.org/ui/components/fab/#collapse-to-the-icon).

- **Deprecated: `size="medium"` on `FAB`.** In 0.2.0, `medium` becomes the
  80dp Medium FAB of MD3 Expressive, and `FAB_SIZES.medium` changes to 80.
  The new `size="baseline"` is the 56dp FAB, and it's now the default. To
  keep 56dp, pass `size="baseline"` or no `size`, and read
  `FAB_SIZES.baseline`. Your editor doesn't mark a deprecated prop value,
  so `size="medium"` prints one warning in development mode.

## 0.1.5 — 2026-12-22

**This release fixes two `BottomSheet` bugs that show when the sheet opens
again.** No breaking changes.

- **Fix: an uncontrolled `BottomSheet` opens at `defaultSnapIndex` each
  time.** Before, a sheet with no `snapIndex` opened again at the snap point
  where the user left it. When that index isn't the default, the open also
  calls `onSnapIndexChange` with the default, so a state that mirrors the
  index stays correct.

- **Fix: a `BottomSheet` no longer shows for one frame before it slides
  in.** When the sheet opened again, one frame could show it at the snap
  point of its last open, with no scrim. Now the sheet changes its opacity
  and its position in the same frame. Don't set `opacity` in the `style` of
  the sheet: the sheet animates it, as it animates `transform`.

- **`useWindowDimensions` from `core` no longer names the `ScaledSize`
  type, which React Native 0.88 deprecates.** The return type has the same
  fields: `width`, `height`, `scale` and `fontScale`.

- **The docs show how to load icon SVGs from a URL.** Return `SvgUri` from
  `react-native-svg` in your icon resolver. See
  [Icons](https://rootnative.org/ui/icons/#svgs-from-a-url).

- **The accessibility docs drop the tip to call `preventDefault` in your
  own `onKeyDown` to stop a Space press.** Let the control handle Space: if
  your `onKeyDown` also changes the value on Space, the value can change
  twice. A `Pressable` of your own answers Space for the `checkbox`,
  `switch`, `radio` and `tab` roles on react-native-web 0.22, and only for
  `button` on 0.21.

## 0.1.4 — 2026-12-21

**This release fixes large text in the app bars and the navigation
components, and exports the bar heights for the snackbar offset.** No
breaking changes.

- **`Typography` takes an MD3 color role in `color`**, such as
  `color="onSurfaceVariant"`. A role follows the light or dark theme, so you
  don't need a theme hook. `color` still takes any color string, and it still
  wins over `style.color`. The new `TypographyColor` type names both forms.

- **`components` exports `NAVIGATION_BAR_HEIGHT` and
  `BOTTOM_APP_BAR_HEIGHT`.** Pass one to `useSnackbarOffset` where you render
  the bar, so a snackbar shows above the bar and not on it. Neither height
  includes the bottom inset, because the snackbar adds the inset itself.
  Don't pass them through `snackbarOffsetFor`: it adds the 16dp margin of a
  FAB. See
  [Snackbar](https://rootnative.org/ui/components/snackbar/#above-a-bottom-bar).

- **Fix: `AppBar` no longer cuts its title and subtitle at a large text
  size.** Each variant caps both lines at the size that fits a 64dp bar:
  2.28× for a title only, and 1.45× with a subtitle. A `medium` or `large`
  bar has the same cap, because it's 64dp high when it collapses.

- **Fix: a `medium` or `large` `AppBar` grows at a large text size**, so its
  title stays under the icons of the top row. Before, the title could reach
  the icons. A collapsing bar scrolls the extra height away. At the default
  text size, each bar keeps its MD3 height.

- **Fix: a label of `NavigationBar` and `NavigationRail` stops growing at a
  1.3× text scale.** A label is one line in a narrow item, so a larger size
  cut most labels to "…". The screen reader still reads the whole label.

- **Fix: each `NavigationRail` destination is 56dp tall, as in MD3.** Before,
  padding at both ends made a destination 60dp, or 64dp with no label. On a
  phone in landscape, the last destination could go under the bottom inset.
  The indicator now sits at the top edge, with 4dp under the label. A larger
  text size still makes a destination taller.

- **Fix: on the web, a modal `BottomSheet` takes the focus itself when it
  opens.** Before, the focus went to the drag handle, and Safari drew a focus
  ring on it after a tap. Now a screen reader reads the sheet, and the first
  Tab goes to the drag handle.

- **Fix: a long `Button` label wraps beside its icon.** Before, the label
  took the full width and pushed the icon out of the button, on iOS, on
  Android and on `@rootnative/web` 0.3.0. Now the label wraps, and the button
  grows taller.

- **Both templates install `@rootnative/inertia` `~0.1.3`**, so a new project
  from `rootnative create` gets the newest inertia patch. Before, they pinned
  `0.1.0`. The README of the new project has the project name as its title.

- **Both templates move from `@rootnative/web-expo` `~0.2.1` to `~0.3.0`.**
  A new project from `rootnative create` gets `@rootnative/web` 0.3.0 on the
  web. The template code doesn't need a change.

- **The docs give `@rootnative/web` `>=0.2.1 <0.4.0` as the tested range of
  the web runtime.** An app on 0.2.x can stay there. To move to 0.3.0, read
  the breaking changes in the
  [changelog of `@rootnative/web`](https://github.com/rootnative/web/blob/main/packages/web/CHANGELOG.md).

- **The docs say how to load the icon font on the web with
  `expo/AppEntry.js`.** With that entry, each icon draws as an empty box on
  the web, with no error. Add `import 'expo-font'` once in `App.tsx`. See
  [Icons](https://rootnative.org/ui/icons/#the-web-with-expoappentryjs).

## 0.1.3 — 2026-12-18

**This release accepts the runtime of Expo SDK 57 again, next to Expo SDK 58
and 59.** No breaking changes, and no change to how a component works.

- **`core`, `components` and `icons` accept React 19.2.3 and React Native
  0.86.** `components` also accepts Reanimated 4.5 and
  `react-native-worklets` 0.10. Each range has one more part
  (`react-native ~0.86.0 || ~0.88.0 || ~0.89.0`), so keep Reanimated and
  worklets on the versions of one SDK: Reanimated 4.5 needs worklets 0.10.

- **An Expo SDK 57 app needs `@rootnative/inertia` `0.1.3` or later.** That
  is the first inertia version that accepts Expo SDK 57 again. In a
  development build or a store build, install Reanimated 4.5.3 or later:
  Reanimated 4.5.0 to 4.5.2 can show a view at its `initial` value after its
  animation ends. Expo Go 57 runs 4.5.1.

- **On the web, an Expo SDK 57 app uses `react-native-web`.**
  `react-native-svg` 15.15.4, the version of Expo SDK 57, reads `Touchable`
  from React Native when it loads, and `@rootnative/web` doesn't have it yet.
  So on `@rootnative/web`, the web export of an SDK 57 app fails.

- **The ref types of `TextField`, `SearchBar` and `SearchView` name the
  instance through `ComponentRef`**, such as
  `ComponentRef<typeof TextInput>`, because React Native 0.86 doesn't export
  `TextInputInstance`. On React Native 0.88 and 0.89 the type is the same as
  before.

- **`rootnative upgrade` stays on the line of your project.** It updates
  `@rootnative/core` to the newest version with the same first two digits,
  such as `0.1.x`. A newer line can have breaking changes, so `upgrade` only
  tells you about it. Pass `--latest` to move to the newest line.

- **`rootnative init` installs a `@rootnative/core` that fits your React
  Native version.** When the project has none, `init` installs the newest
  version whose `react-native` peer range admits your React Native version,
  and pins `registryVersion` to the tag of that version. `rootnative doctor`
  warns when `registryVersion` isn't the tag of the installed version.

- **The templates and the example app stay on Expo SDK 58.**
  `rootnative create` makes an SDK 58 project.

## 0.1.2 — 2026-12-17

**This release accepts the runtime of Expo SDK 59, next to Expo SDK 58.**
No breaking changes, and no change to a component.

- **`core`, `components` and `icons` accept React Native 0.89.**
  `components` also accepts Reanimated 4.8 and `react-native-worklets`
  0.14. The versions of Expo SDK 58 stay in the ranges: React Native 0.88,
  Reanimated 4.7 and worklets 0.13. Each range has one part for each SDK
  (`react-native ~0.88.0 || ~0.89.0`), so keep Reanimated and worklets on
  the versions of one SDK: Reanimated 4.8 needs worklets 0.14.

- **Reanimated and `react-native-worklets` are required peers of
  `components`.** Before, its `package.json` marked them as optional, but
  no app runs without them: the `ThemeProvider` of `core` reads the
  motion settings of `@rootnative/inertia`, and inertia imports
  Reanimated. The ranges didn't change, so an app that works has both.

- **An Expo SDK 59 app needs `@rootnative/inertia` `0.1.2` or later.**
  That is the first inertia version that accepts React Native 0.89.

- **On the web, an Expo SDK 59 app runs on `@rootnative/web`.** Expo SDK
  59 installs `react-native-web` 0.22, and the library isn't tested on it
  yet. `react-native-web` 0.21 stays supported.

- **The templates and the example app stay on Expo SDK 58** until Expo
  SDK 59 is the stable SDK. `rootnative create` makes an SDK 58 project.

## 0.1.1 — 2026-12-16

**This release accepts `@rootnative/inertia` `0.1.x`, and new projects
start on it.** No breaking changes. The `@rootnative/inertia` peer of
`core` and `components` is now `~0.0.26 || ~0.1.0`, so an app can stay on
`0.0.26` or move to `0.1.x`.

- **`core` and `components` accept `@rootnative/inertia` `0.1.x`.**
  Before, the peer range ended below `0.1.0`, so a package manager
  reported a peer conflict for an app on inertia `0.1.0`.

- **Both templates install `@rootnative/inertia` `0.1.0`.** A new project
  from `rootnative create` gets the current inertia, not `0.0.26`.

- **The npm description and the README of `components` start with one
  line that says what the library is:** Material Design 3 components for
  React Native that run in Expo Go.

## 0.1.0 — 2026-12-14

**This release removes two deprecated theme names, and `Grid` has the
correct columns in a static export.** It has two breaking changes, both in
`@rootnative/core`. The `@rootnative/core` peer of `components` and
`icons` is now `~0.1.0`, so update all the packages together. The
`@rootnative/inertia` floor stays at `0.0.26`.

- **Breaking: `@rootnative/core` no longer exports the `Theme` type.** Use
  `MaterialTheme`. It's the same type, so you only change the name:
  replace `import type { Theme }` with `import type { MaterialTheme }`.

- **Breaking: `@rootnative/core` no longer exports the `material`
  object.** Import `lightTheme`, `darkTheme` and `defaultTopAppBarTokens`
  from `@rootnative/core`. Replace `material.lightTheme` with
  `lightTheme`, and do the same for the other two names.

- **`Grid` has the correct columns in a static export on
  `@rootnative/web` 0.2.1 and later.** A static export renders with no
  window, so a breakpoint map in `columns` or in the `span` of a
  `Grid.Cell` gave the `compact` columns in the HTML. A wide window
  showed them until the script ran, and then the grid changed. Now the
  grid writes the width of each breakpoint as CSS media queries, so the
  HTML is correct at each window width. The props don't change. On iOS,
  on Android, and on `react-native-web`, the grid reads the window width
  as before. See [Grid](https://rootnative.org/ui/components/grid/).

- **Fix: a `Grid` cell has the correct width after a rotation on iOS and
  Android.** Before, a cell could keep the width of the old orientation
  until the screen loaded again. A cell now sets its share of the row as
  a `width`, not as a `flexBasis`. A `flexBasis` in the `style` of a
  `Grid.Cell` still wins over that width.

- **Both templates move from `@rootnative/web-expo` `~0.0.12` to
  `~0.2.1`, and they have `@babel/core`.** A new project from
  `rootnative create` gets the `Grid` columns in its static export. Yarn
  no longer prints a warning about an unmet `@babel/core` peer at the
  install.

- **The docs give `@rootnative/web` `>=0.2.1 <0.3.0` as the tested range
  of the web runtime.** An older version still runs the components, but
  the tests don't cover it.

## 0.0.8 — 2026-12-13

**This release deprecates two theme names, and moves the templates to
Expo SDK 58.1.** No breaking changes, and no peer range moves. The
`@rootnative/inertia` floor stays at `0.0.26`.

- **Deprecated: the `Theme` type of `@rootnative/core`.** Use
  `MaterialTheme`. It's the same type, so you only change the name. Your
  editor now marks `Theme` as deprecated, and `0.1.0` removes it.

- **Deprecated: the `material` object of `@rootnative/core`.** Import
  `lightTheme`, `darkTheme` and `defaultTopAppBarTokens` from
  `@rootnative/core`. They're the same objects as `material.lightTheme`,
  `material.darkTheme` and `material.defaultTopAppBarTokens`. `0.1.0`
  removes `material`.

- **Both templates move to Expo SDK 58.1.2 and React Native 0.88.2.**
  This applies to a new project from `rootnative create`.

## 0.0.7 — 2026-12-09

**`BottomSheet` stays above the on-screen keyboard.** No breaking changes.
The peer ranges have a new form, but they allow the same versions. The
`@rootnative/inertia` floor stays at `0.0.26`.

- **`BottomSheet` moves above the on-screen keyboard.** On iOS and
  Android, the keyboard no longer covers a text field in a sheet. The
  sheet lays out in the space above the keyboard:
  - A content-sized sheet keeps its height, or shrinks to fit that space.
  - A percentage snap point, such as `'50%'`, takes its share of that
    space.
  - The sheet takes no bottom inset while the keyboard shows.

  You don't need a `KeyboardAvoidingView` in the sheet. If you added one
  for this, remove it. If the content can be taller than the space above
  the keyboard, put it in a `ScrollView`.

- **`BottomSheet` gets its full height on Android when edge-to-edge is
  off,** as in Expo Go. Before, the sheet had 24dp less room than the
  screen gives it, so its tallest height and its percentage snap points
  were too small.

- **The peer ranges are written as `~x.y.z`.** For example, the
  `@rootnative/inertia` peer was `>=0.0.26 <0.1.0`, and it's now
  `~0.0.26`. Expo Snack read the upper bound as the version to install.
  That version doesn't exist, so Snack couldn't bundle
  `@rootnative/components`. The `@rootnative/core` peer has the same new
  form. Each new range allows the same versions as before.

- **The links to the docs and the demo go to `rootnative.org/ui`.** This
  covers the READMEs, the `llms.txt` files, both templates, the npm
  homepage of each package, and the files that the CLI writes. It also
  covers the development warning for a theme with no MD3 roles. The old
  `rootnative.github.io` links redirect to the new address.

- **The `$schema` URL in `rootnative.json` loads.** `rootnative init`
  writes `https://rootnative.org/ui/schema.json` there. That address now
  serves the schema, so your editor can check the file.

- **Both templates move from `@rootnative/web-expo` `~0.0.9` to
  `~0.0.12`.** This applies to a new project from `rootnative create`.

- **`@rootnative/seo` no longer releases with these packages.** `0.0.6` is
  its last version from here. Its newer versions and its guide are in the
  [`@rootnative/web` docs](https://rootnative.org/web/seo/why/).

## 0.0.6 — 2026-12-03

**A new `SplitButton` component, and more for the vertical menu.** No
breaking changes, and no peer range moves. The `@rootnative/inertia`
floor stays at `0.0.26`.

- **New: `SplitButton`, the MD3 Expressive split button.** It has two
  buttons in one row. The leading button does the main action, and the
  trailing button, an icon only, opens a menu of related actions. Put it
  in the `anchor` of a controlled `Menu` with `align="end"`, and connect
  `expanded` and `onExpandedChange` to the menu. It takes the four
  `Button` variants (`filled`, `tonal`, `elevated`, `outlined`) and the
  five sizes, from `extraSmall` to `extraLarge`. Import it from
  `@rootnative/components/split-button`, or run `rootnative add
  split-button`.

- **The split button changes its shape with its state.** On a press, the
  inner corners of the pressed button grow. While `expanded` is `true`,
  the trailing button is fully round, and the default chevron turns 180°.
  A `trailingIcon` that you pass doesn't turn. At `extraSmall` and
  `small`, each button adds vertical touch area to reach 48dp.

- **New: `colorStyle` on a vertical `Menu`.** `colorStyle="vibrant"` puts
  the groups on `tertiaryContainer` and a selected item on `tertiary`, for
  more emphasis. The default is `standard`. A baseline menu ignores the
  prop and warns in development.

- **New: `supportingText` and `selectedLeadingIcon` on `Menu.Item` in a
  vertical menu.** `supportingText` puts a second line under the label.
  `selectedLeadingIcon` is the leading icon while the item is selected or
  checked. On an item with no `leadingIcon`, it grows in on selection, and
  the label moves to make room. A baseline menu ignores both props and
  warns in development.

## 0.0.5 — 2026-11-29

**A new `Toolbar` component, and a web target on `@rootnative/web` in
both templates.** No breaking changes, and no peer range moves. The
`@rootnative/inertia` floor stays at `0.0.26`.

- **New: `Toolbar`, the MD3 Expressive toolbar.** It shows a row of
  actions for the current screen. `variant` sets its type. `floating`, the
  default, is a 64dp pill at elevation level 3 over the content, and
  `orientation="vertical"` stands it on its side. `docked` is a full-width
  64dp bar at the bottom edge, and MD3 recommends it in place of the
  bottom app bar. `colorStyle` picks `standard` or `vibrant` colors. A
  `standard` `IconButton` takes the toolbar colors with no prop, and a
  selected toggle fills with the selected container of the color style. A
  prop that fits only one type is a type error on the other. Import it
  from `@rootnative/components/toolbar`, or run `rootnative add toolbar`.

- **A floating toolbar can expand and collapse, and can hold a FAB.**
  `leading` and `trailing` show only while `expanded` is `true`, and open
  or close with the MD3 fast spatial spring. `fab` puts a FAB beside the
  toolbar. With a FAB, `expanded` shows or hides the whole toolbar, and the
  FAB grows while the toolbar is hidden. A closed part leaves the
  screen-reader tree and the tab order. While a screen reader is on, on
  iOS and Android, the toolbar stays expanded.

- **A toolbar can hide on scroll.** Pass the scroll offset from
  `useScroll()` of `@rootnative/inertia` as `scrollOffset`. A docked
  toolbar moves down, and a floating toolbar leaves by `hideEdge`.

- **`rootnative create` gives a web target that runs on
  `@rootnative/web`.** Both templates now have a `metro.config.js` that
  runs the web target on `@rootnative/web`. The `with-router` template
  used `react-native-web` before. The `blank` template had a `web` script
  but no web packages, so it now has them. To use `react-native-web`,
  follow the comment in `metro.config.js`.

- **Docs: the steps to install on bare React Native.** The Installation
  page tells you to leave out `expo-font`, run `pod install` and build
  again. A new section of the Icons page shows how to add the icon font to
  `Info.plist` on iOS. Without that step, each icon draws as a `?` in a
  box.

- **Docs: the `BottomAppBar` page says that MD3 now recommends the docked
  toolbar.** `BottomAppBar` stays in the library, with no change.
  `rootnative add bottom-app-bar` also copies `useBarHideOnScroll.ts` and
  `useScreenReaderEnabled.ts` now, which `Toolbar` shares.

## 0.0.4 — 2026-11-27

**The components work on `@rootnative/web`, and four web fixes.** On the
web, you can now use `@rootnative/web` or `react-native-web`. No API
changes, and no peer range moves. The `@rootnative/inertia` floor stays at
`0.0.26`.

- **The web runs on `@rootnative/web` too, and we recommend it.** The
  components are tested in Chromium, Firefox and WebKit on
  `@rootnative/web` `>=0.0.9 <0.1.0` and on `react-native-web` 0.21. Your
  component code is the same on both, so you can change the runtime later.
  The Installation page has the setup of each one.

- **Fix: in RTL, a web runtime that swaps left and right mirrors each side
  one time.** `Slider`, `LinearProgress`, `Tabs`, `ButtonGroup` and
  `Carousel` mirror a physical side by hand on the web, because
  `react-native-web` keeps the sides physical. A runtime that swaps `left`
  and `right` itself then flipped them back: the `Slider` filled from the
  wrong side. The components now read
  `I18nManager.doLeftAndRightSwapInRTL` on the web, and mirror by hand only
  when the runtime doesn't. On `react-native-web`, iOS and Android, nothing
  changes.

- **Fix: a click on the scrim closes the overlay on `react-native-web`.**
  After the entrance ended, a click on the scrim didn't close a `Dialog`,
  a `BottomSheet`, a `SideSheet` or a `NavigationDrawer`. A full-size
  animated layer took the click. Escape worked. On iOS and Android, nothing
  changes.

- **Fix: `hitSlop` reaches the web.** `Button`, `Switch`, `ButtonGroup`,
  `Chip`, `Avatar`, `ListItem` and `Card` turned their `hitSlop` off on the
  web. They now pass it on each platform, so a web runtime that has the
  prop gets the 48dp touch target. `react-native-web` drops the prop, so
  nothing changes there.

- **Fix: `SearchBar` and the `SearchView` header are a `search` landmark on
  each web runtime.** A web runtime can render `accessibilityRole="search"`
  as `role="searchbox"`, which is the role of the input inside. Both
  components now set `role="search"` on the web. `rootnative add
  search-bar` and `rootnative add search-view` also copy
  `searchLandmark.ts` now.

- **Fix: `rootnative doctor` prints an install command that works in a
  project with no Expo.** For a missing peer, it printed `npx expo install
  <package>`, also in a bare React Native project, which has no `expo`
  CLI. It now prints the command of your package manager there.

- **Docs: the library works in a bare React Native app with no Expo.** The
  Installation page and `llms.txt` now say so.

## 0.0.3 — 2026-11-22

**A fix for right-to-left apps that have no `SafeAreaProvider`, and the
Node range of the CLI.** No API changes, and no peer range moves. The
`@rootnative/inertia` floor stays at `0.0.26`.

- **Fix: in RTL, each side inset lands on its own side when the app has no
  `SafeAreaProvider`.** On iOS and Android, the root `PortalHost` now adds a
  `SafeAreaProvider` when the app has none. So `Layout`, `AppBar` and the
  other components that apply insets read the insets from its context.
  Before, they used the native `SafeAreaView` of
  `react-native-safe-area-context`, and in RTL React Native moved its left
  inset to the right. With a cutout on one side, as in landscape on Android
  15 and later, the inset padded the side without the cutout, and the
  content sat under the cutout. Expo Router adds a provider of its own, so
  its apps had no problem, and for them nothing changes. `PortalHost` adds
  no provider on the web. In development, a `SafeAreaView` outside any
  provider now warns one time in native RTL. `rootnative add portal` also
  copies `safe-area.tsx` now, and needs `react-native-safe-area-context`,
  which is already a required peer. What to check: if your app has no
  `SafeAreaProvider` and no Expo Router, look at a `Layout` or an `AppBar`
  that doesn't start at a screen edge. It now pads by the insets of the
  window, as it already did in an app with a provider.

- **Fix: `@rootnative/cli` declares the Node range that React Native 0.88
  needs.** The `engines` field is `^22.13.0 || ^24.3.0 || >=26.0.0` now. It
  was `>=18`, but an Expo SDK 58 project already needs Node 22.13 or later
  for React Native and Expo. Nothing changes in a project that runs today.

- **Docs: two wrong facts are fixed.** `llms.txt` gave the optional peers
  of SDK 57. It now gives `react-native-reanimated >=4.7.0 <4.8.0` and
  `react-native-worklets >=0.13.0 <0.14.0`, the ranges that
  `@rootnative/components` declares. The Motion page said that `useSpring`
  and `useBooleanSpring` ignore reduced motion. They honor it. Use
  `useAnimation` for a theme transition name, because the spring hooks take
  spring names only.

## 0.0.2 — 2026-11-21

**One fix: the `@rootnative/core` peer range has an upper bound.** No
component, theme or CLI code changes.

- **Fix: the `@rootnative/core` peer of `components` and `icons` stops
  before the next breaking core version.** It's `>=0.0.2 <0.1.0` now.
  Before, it was `>=0.0.1` with no end, so a breaking core `0.1.0` satisfied
  the peer of a `0.0.x` package. The registry entries that `rootnative add`
  reads have the same range. Nothing changes in your app.

## 0.0.1 — 2026-11-21

**The first release with a stability promise, and one breaking type
change, in `@rootnative/core`.** `BaseTheme` keeps only `colors` and
`typography`, and the MD3 token groups are on `Theme`. Code that uses the
default theme, `createTheme` or `useTheme()` with no type argument needs no
change. Four components move closer to the MD3 spec, and you can see it:
`Chip`, `Switch`, `Slider` and `NavigationBar`. Each of these entries ends
with what to check.

Most other fixes are for right-to-left layouts, in native RTL and on the web
under `<html dir="rtl">`. A component also doesn't crash on a theme that
isn't an MD3 theme, and two CLI fixes make the components that
`rootnative add` installs compile. No peer range moves. The
`@rootnative/inertia` floor stays at `0.0.26`.

- **Breaking: `BaseTheme` has no MD3 token group.** `shape`, `spacing`,
  `stateLayer`, `elevation` and `motion` moved from `BaseTheme` to `Theme`
  (also exported as `MaterialTheme`). `BaseTheme` is now `colors`,
  `typography` and an index signature, so a custom design system adds token
  groups of its own, with its own names. Before, a custom theme had to
  fill the five MD3 groups. What to change: code that reads `theme.shape`,
  or another MD3 group, from a value typed as `BaseTheme` gets a type
  error. Type that value as `Theme`. Nothing changes at run time.

- **Fix: a component doesn't crash on a theme that isn't an MD3 theme.**
  With a custom theme that had no MD3 typography roles, 13 components threw
  at render, such as `Button`, `Chip`, `TextField` and `Typography`. Each
  component now takes the missing tokens from the default MD3 light theme,
  so it renders. In development, it warns one time and names the docs
  section. The components still read the MD3 roles. Give them an MD3 theme,
  and add your own tokens beside the MD3 ones. The Theming page says which
  parts of the theme take any role names.

- **Fix: a shadow uses the `shadowColor` of the theme.** On the web, and in
  each `boxShadow` string, the shadow was always black. So a theme that
  changed `shadowColor` in an elevation level got that color on native
  only. Both paths now paint `shadowColor` at `shadowOpacity`. The default
  MD3 theme gives the same shadow as before.

- **`Layout` takes the React Native view props.** `LayoutProps` now extends
  `ViewProps`. Before, `testID`, `nativeID` and `onLayout` on a `Layout`
  were type errors, and they didn't reach the node. `Layout` forwards each
  prop that it doesn't use to its root node, as the other components do.

- **A flat `Chip` draws its outline in `outlineVariant`.** The MD3 tokens
  of the four chip kinds give the outline as `outlineVariant`, and the
  border was `outline`. The disabled outline, the 1dp width and the
  selected filter chip don't change. What to check: the border of a flat
  chip has less contrast than before, in the light and the dark theme. An
  `elevated` chip has no border, so it doesn't change.

- **The `Switch` thumb is placed by its center, as MD3 does.** The thumb
  was placed by its start edge. So a pressed thumb grew toward the end
  only, and the thumb of an off switch sat off its MD3 position. The center
  is now 16dp from the start edge when off and 36dp when on, at each thumb
  size. One spring drives the size, so the thumb doesn't dip two times at
  the end of a toggle to off. What to check: nothing in your code. The
  track size doesn't change.

- **The `NavigationBar` indicator grows by its width, as MD3 does.** The
  pill scaled from 40% of its width, so its round ends were flat during
  the motion. It now grows its width from 0 around its center, and the
  ends stay round. A second spring fades the pill and the `selected` label.

- **The `Slider` handle matches MD3.** The handle is 44dp high. It was
  20dp. The halo around the handle on hover, focus and press is gone: MD3
  has none. A visible keyboard focus narrows the handle to 2dp, as a press
  does, and the focus ring is a pill around the handle. What to check: a
  value label that is always visible sits above the higher handle, outside
  the box of the slider. Leave room above it.

- **Fix: a plain text anchor of a `Tooltip` stays text.** The tooltip put
  `onLongPress` on its anchor. React Native reads a `Text` with a press
  handler as a link, so a screen reader read a plain text anchor as a
  link. For a `Text` or a `Typography` with no press handler and no `href`,
  the wrapper now takes the long press and the tap, and the anchor gets
  only the focus handlers. An anchor that is a control doesn't change.

- **Fix: `ButtonGroup` keeps its value props off its container.** `value`,
  `defaultValue` and `onValueChange` reached the container view. A renderer
  that passes unknown props to the DOM logged a warning for them. The
  selection doesn't change.

- **Fix: components mirror in native RTL.** In an RTL app on Android and
  iOS:
  - `Carousel`: in RTL, Android and iOS report the scroll offset from the
    left edge, and the content starts at the right. So on Android the
    `multi-browse` and `hero` variants, and a carousel with `onItemPress`,
    drew no item. On iOS, the first scroll sized the items as if the
    carousel were at its far end, and `scrollToIndex` went to the mirrored
    item. The carousel now reads the offset from the start on both.
  - `Slider`: the active track started at the left edge, on the wrong side
    of the handle. A range slider was correct.
  - `LinearProgress`: the wave of a `wavy` bar started at the left edge and
    overlapped the mirrored track, and the indeterminate segment moved from
    left to right.
  - `Tabs`: the active indicator sat outside the row, so no tab showed it.

- **Fix: the input text starts at the start edge in RTL.** On Android and
  on the web, Latin text in a `TextField`, `SearchBar` or `SearchView`
  aligned left in an RTL layout, while the label and the icons mirrored.
  The value and the placeholder now align with the start edge. A
  `textAlign` in `inputStyle` still wins. What to check: on Android and the
  web, RTL-script text in an LTR layout now aligns left, as it does on iOS.

- **Fix: the `SearchView` back arrow points to the start edge in RTL.**
  `backIcon` defaults to `arrow-left`, and to `arrow-right` in RTL. A
  custom `backIcon` doesn't change.

- **Fix: a detached `SideSheet` keeps its 16dp margin from the safe area.**
  The margin counted from the screen edge. So in landscape the card ran
  into a notch on its side, and in portrait its top ran under the status
  bar. Inside a `SafeAreaProvider`, the margin now adds the inset of each
  edge that `insetTop`, `insetBottom` and `insetSides` turn on. What to
  check: a detached sheet starts below the status bar now.

- **Fix: components mirror on the web under `<html dir="rtl">`.**
  react-native-web put each start and end style, such as `paddingStart`, on
  its LTR side, also in a `StyleSheet.create` style. So these parts didn't
  mirror:
  - `SideSheet` (modal): the 56dp strip of scrim, so the sheet sat 56px in
    from its edge, and the rounded corners and the header insets.
  - `NavigationDrawer` (modal): the 56dp strip of scrim, the rounded end
    corners, and the 16dp and 24dp item padding.
  - `TextField`: the icon margins, so each icon sat 20px too far in and the
    resting label ran into a leading icon. Also the gap before the
    character counter.
  - `Button`: the narrower padding of the icon side, and the 8dp gap
    between the icon and the label.
  - `ButtonGroup`: the gap between an icon and its label. In a connected
    group, the first item sat at the right edge with its round corners on
    its inner side, and the last item the other way.
  - `FAB`: on an extended FAB with an icon, the 16dp and 20dp padding and
    the 12dp gap between the icon and the label.
  - `Chip`: the close target of an input chip, or of a selected filter
    chip, sat on top of the avatar or the check icon. Also the narrower
    padding and the gaps.
  - `ListItem` and the list headline: the 16dp and 24dp padding, and the
    gaps beside the leading and trailing content.
  - `Menu.Item`: the trailing text, or a trailing icon with no text, sat
    beside the label, not at the end of the row.
  - `Dialog` (full screen): the header padding. `Snackbar`: the padding and
    the gap before the action.
  - `AppBar`: the end padding of an expanded title. `BottomAppBar`: the
    padding before the first icon and after the FAB.
  - `Badge`: an anchored badge sat on the top-right corner of its anchor,
    not the top-left. `Divider`: `insetStart` indented from the left.
  - `LinearProgress`: the bar didn't mirror at all. `Tabs`: a scrollable
    row didn't scroll to a selected tab that was out of view.

  These parts, the `ps`, `pe`, `ms` and `me` insets of a `Box`, and the
  halo of a `Switch` also follow a change of `dir` at run time now. Native
  doesn't change, and a style that you pass in `style` still wins as before.

- **`resolveLogicalKey` keeps the logical key on the web in LTR.** It
  returns the physical key only under `<html dir="rtl">`, where
  react-native-web would put a logical key on the wrong side. In LTR it now
  returns the key you pass (`'start'`, not `'left'`). The rendered side is
  the same. A later style that sets the same logical key now replaces it, as
  for any other style key.

- **Fix: `rootnative add` installs RTL-aware components that compile.**
  `AppBar`, `Box`, `Menu`, `Switch`, `TextField` and the components fixed
  for RTL in this release import `resolveLogical` or `resolveLogicalKey`
  from the utils. The CLI didn't copy those names into the utils barrel of
  your project, and for some components it didn't copy `rtl.ts` at all, so
  the installed component didn't compile.

- **Fix: `rootnative update` keeps the type exports of the utils barrel.**
  It rewrote `rootnative-utils.ts` with the value exports only, so a
  component that imports a type from the utils, such as `IconSource`,
  didn't compile after an update. `update` now writes the same barrel as
  `add`.

- **Docs: where `style` lands, and what the theme takes.** The API
  stability page has a new section, "Where `style` lands", with the rule
  for each kind of component. The Theming page says which parts of the
  theme take any role names, and its custom theme example compiles. The
  README and the docs say that the theme engine is design-system agnostic,
  and that the components follow Material Design 3.
