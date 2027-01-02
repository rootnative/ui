---
description: Move an app from Root Native UI 0.2.x to 0.3.0. The Material Design 3 themes are in @rootnative/material3 now, and one command lists each line that you must change.
---

# Upgrade to 0.3.0

In `0.3.0`, everything for Material Design 3 is in one package,
`@rootnative/material3`: the components, the themes, `createMaterialTheme` and
the system colors of Android. `@rootnative/core` is the theme engine for any
design system, and it has no theme of its own.

Most apps change some imports and types, and nothing else. The components keep
their props, their subpaths and their look.

:::tip

`0.2.4` has the old and the new imports. So you can update to `0.2.4`, change your
code while everything works, and then move to `0.3.0`. Write the versions in the
install. Without them, you get `0.3.0`:

<PackageManagerTabs cmd="npm install @rootnative/core@~0.2.4 @rootnative/components@~0.2.4 @rootnative/material3@~0.2.4" />

:::

**Your app stays on `0.2.x` for now?** Its docs are at
[rootnative.org/ui/0.2.x](https://rootnative.org/ui/0.2.x/).

**Your app is on `0.1.x`?** Read the
[breaking changes of `0.2.0`](https://github.com/rootnative/ui/blob/main/CHANGELOG.md)
too. They change two sizes of `FAB`, and they need `@rootnative/inertia` `0.1.x`.

## Update the packages

One command updates them, with npm, yarn, pnpm or bun:

```bash
npx rootnative@latest upgrade --latest
```

It moves `@rootnative/core`, and each package of ours that your app has, to
`0.3.0`. It keeps `@rootnative/components`, and it installs
`@rootnative/material3`, which that package needs now. Then go to
[Find the code to change](#find-the-code-to-change).

The command asks one question before it installs. In a script, in CI or in an AI
tool, add `--yes`. Without a terminal and without `--yes`, it stops with an error.

You can also do it by hand. First uninstall the package that you no longer need. `@rootnative/material3` has
everything from it. If you do this after the install, your package manager can
warn about a wrong peer version:

<PackageManagerTabs cmd="npm uninstall @rootnative/components" />

If your app has `@rootnative/dynamic-color`, uninstall it too. It has no `0.3.0`,
and `@rootnative/material3` has its names.

Then install the new versions:

<PackageManagerTabs cmd="npm install @rootnative/core@~0.3.0 @rootnative/material3@~0.3.0" />

If you use `@rootnative/icons`, add `@rootnative/icons@~0.3.0`.

Update these packages together. A `0.2.x` version of one doesn't work with a
`0.3.0` version of another, and `doctor` tells you when the versions don't fit.

:::note

You can keep `@rootnative/components` for now. Don't uninstall it, and add
`@rootnative/components@~0.3.0` to the install. It exports everything from
`@rootnative/material3`, so those imports keep working. It needs
`@rootnative/material3` in your project. Yarn doesn't install that for you.

:::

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
removed. Its last line gives the total, so you know the size of the work. Run it
before the update too: it gives the same lists for an app on an older version.

After the update, `doctor` can make most of these changes for you:

```bash
npx rootnative@latest doctor --fix
```

It changes each import of a moved name, and it adds the file that
[registers the type of your theme](#give-usetheme-a-type). After you uninstall
`@rootnative/components`, it changes those imports too. Commit your work first,
and read the changes with `git diff`. Then run your formatter and your linter:
`--fix` can leave two imports from one module. It doesn't add a `theme` to a
`ThemeProvider`, and it leaves a copied component to `upgrade --all`.

## Rename the component package

Replace `@rootnative/components` with `@rootnative/material3` in each import. Each
subpath keeps its name, so a search and replace in your editor does all of it:

```diff
-import { Button, Card } from '@rootnative/components'
-import { BottomSheet } from '@rootnative/components/bottom-sheet'
-import { mdiResolver } from '@rootnative/components/mdi'
+import { Button, Card } from '@rootnative/material3'
+import { BottomSheet } from '@rootnative/material3/bottom-sheet'
+import { mdiResolver } from '@rootnative/material3/mdi'
```

After you uninstall the old package, `doctor` lists each file that still imports from
it.

## Change the theme imports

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
`theme.spacing.md`.

Register the type of your theme one time, and no call changes. Add a file to
your app, for example `rootnative.d.ts` next to `tsconfig.json`:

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

This needs `@rootnative/core` `0.3.1` or later. You can also pass the type at a
call:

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

## Errors that you can see

An app that skips `0.2.4` gets no warning before the update. These errors mean that
an old import or an old package is left. `npx rootnative@latest doctor` lists each
one:

| Error | What to do |
| --- | --- |
| `ThemeProvider got a { light, dark } pair with no light theme` | [Import the themes](#change-the-theme-imports) from `@rootnative/material3/theme` |
| `ThemeProvider got theme={undefined}` | The same |
| `Module '"@rootnative/core"' has no exported member 'lightTheme'` | The same |
| `Unable to resolve "@rootnative/core/create-theme"` | Import `createMaterialTheme` from `@rootnative/material3/create-theme` |
| `Unable to resolve "@rootnative/dynamic-color"` | Import the same name from `@rootnative/material3/dynamic-color` |
| `Unable to resolve "@rootnative/components"` | [Rename the package](#rename-the-component-package) |
| `Unable to resolve module @rootnative/material3/button` from a file of `@rootnative/components` | Your app has `@rootnative/components` `0.3.0` without the package that has the code. [Install `@rootnative/material3`](#update-the-packages) |
| `Module '"@rootnative/components/button"' has no exported member 'Button'` | The same. The component isn't gone |
| A warning about an incorrect or unmet peer dependency of a `@rootnative` package | The versions don't fit. [Update the packages](#update-the-packages) together |
| `useTheme returned an empty theme` | [Pass a theme](#pass-a-theme-when-your-code-reads-it) |
| `'theme.spacing' is of type 'unknown'` | [Give `useTheme` a type](#give-usetheme-a-type) |

## Update the notes for AI tools

`rootnative create` writes a `CLAUDE.md` that points AI tools at
`node_modules/@rootnative/components/llms.txt`. Without that package, the file is
gone. Point your `CLAUDE.md` or `AGENTS.md` at the new one:

```diff
-node_modules/@rootnative/components/llms.txt
+node_modules/@rootnative/material3/llms.txt
```

## Check the result

1. Run `npx tsc --noEmit`. It reports each import and each type that you missed.
2. Run `npx rootnative@latest doctor` again. It must say "No import of a removed
   name".
3. Start the app with a clean cache: `npx expo start --clear`.
4. Open a screen with a dialog, a menu or a sheet, in light and in dark. The app
   must look the same as before.
