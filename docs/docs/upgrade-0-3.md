---
description: Move an app from Root Native UI 0.2.x to 0.3.0. The Material Design 3 themes are in @rootnative/material3 now, and one command lists each line that you must change.
---

# Upgrade to 0.3.0

In `0.3.0`, everything for Material Design 3 is in one package,
`@rootnative/material3`: the components, the themes, `createMaterialTheme` and
the system colors of Android. `@rootnative/core` is the theme engine for any
design system, and it has no theme of its own.

Most apps change some imports and nothing else. The components keep their props,
their subpaths and their look.

:::tip

`0.2.4` has the old and the new imports. So you can update to `0.2.4`, change your
code while everything works, and then move to `0.3.0`.

:::

## Update the packages

<PackageManagerTabs cmd="npm install @rootnative/core@~0.3.0 @rootnative/material3@~0.3.0" />

- If you use `@rootnative/icons`, add `@rootnative/icons@~0.3.0`.
- If your code imports from `@rootnative/components`, add
  `@rootnative/components@~0.3.0` too. It exports everything from
  `@rootnative/material3`, so those imports keep working.
- Uninstall `@rootnative/dynamic-color`. It has no `0.3.0`.

If you copied the components with the CLI, commit your changes to them first. The
update replaces the copied files, but not your
[theme file](./cli.md#the-theme-file). Then run this command in place of the
install:

```bash
npx rootnative@latest upgrade --latest --all
```

Write `@latest` in the command. An older version of the CLI writes a theme import
that doesn't work in your project.

## Find the code to change

```bash
npx rootnative@latest doctor
```

`doctor` prints the file, the line and the new import of each old name. It also
lists the two [defaults](#pass-a-theme-when-your-code-reads-it) that `0.3.0`
removed.

## Change the imports

| Name | Old import | New import |
| --- | --- | --- |
| `lightTheme`, `darkTheme`, `defaultTopAppBarTokens`, `applyRoundness`, `motionTransitions` | `@rootnative/core` | `@rootnative/material3/theme` |
| `MaterialTheme`, `Colors`, `Typography`, `Shape`, `Spacing`, `Elevation`, `ElevationLevel`, `ShadowOffset`, `StateLayer`, `Motion`, `MotionSpring`, `TopAppBarTokens` | `@rootnative/core` | `@rootnative/material3/theme` |
| `createMaterialTheme` | `@rootnative/core/create-theme` | `@rootnative/material3/create-theme` |
| `useDynamicTheme`, `getSystemColors`, `isDynamicColorAvailable`, `SystemColors`, `SystemColorPair` | `@rootnative/dynamic-color` | `@rootnative/material3/dynamic-color` |

Everything else stays in `@rootnative/core`: `ThemeProvider`, `useTheme`,
`useThemeMode`, `defineTheme`, `BaseTheme`, `TypographyToken` and the responsive
hooks.

```diff
-import { ThemeProvider, darkTheme, lightTheme } from '@rootnative/core'
+import { ThemeProvider } from '@rootnative/core'
+import { darkTheme, lightTheme } from '@rootnative/material3/theme'
```

In a project that copies components, the themes and their types come from your own
theme file, `@/lib/rootnative-theme`. Only `createMaterialTheme`,
`motionTransitions` and the names from `@rootnative/dynamic-color` need the
`@rootnative/material3` package there.

## Pass a theme when your code reads it

With no `theme` on `ThemeProvider`, `useTheme()` returned the light Material
Design 3 theme. Now it returns a theme with no tokens, and it prints one warning
in development. So pass the theme:

```diff
-<ThemeProvider>
+<ThemeProvider theme={lightTheme}>
```

The components still have their own default theme. An app that never calls
`useTheme` can leave `theme` out.

## Give `useTheme` a type

`useTheme()` with no type returned `MaterialTheme`. Now it returns `BaseTheme`,
which has only `colors` and `typography`. So TypeScript reports an error on
`theme.spacing.md`. Pass the type of your theme:

```diff
-const theme = useTheme()
+const theme = useTheme<MaterialTheme>()
```

## Check a theme that isn't Material Design 3

A component took a color or a text style from such a theme when the name was the
same, for example `primary`. Now it uses the default Material Design 3 theme for
every token, and it prints one warning in development.

- **You have your own design system.** Put a Material Design 3 theme under the
  `material` key of your theme. See
  [Use library components with a custom theme](./theming.md#use-library-components-with-a-custom-theme).
- **You wrote a Material Design 3 theme by hand.** It needs each token group:
  `colors`, `typography`, `shape`, `spacing`, `stateLayer`, `elevation` and
  `motion`. Spread `lightTheme` first, then add your values.
