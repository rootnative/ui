<!-- Absolute URL: npm does not resolve repository-relative image paths. -->
<img src="https://raw.githubusercontent.com/rootnative/ui/main/assets/brand/rootnative-mark.png" alt="" width="88" height="88" />

# @rootnative/dynamic-color

Material You dynamic color for [Root Native UI](https://github.com/rootnative/ui). On Android 12 and later, your themes get the system color palette: the colors that Android makes from the wallpaper, or that the user picks in Settings.

## Install

```bash
npm install @rootnative/dynamic-color
npx expo install @expo/ui
```

The package reads the palette through the native module of [`@expo/ui`](https://docs.expo.dev/versions/latest/sdk/ui/). Expo Go has that module built in. A development build or a release build gets it when you build the app again. A bare React Native app needs [Expo modules](https://docs.expo.dev/bare/installing-expo-modules/) first.

## Quick start

```tsx
import { ThemeProvider, darkTheme, lightTheme } from '@rootnative/core'
import { useDynamicTheme } from '@rootnative/dynamic-color'

export default function Root() {
  const theme = useDynamicTheme({ light: lightTheme, dark: darkTheme })

  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <App />
    </ThemeProvider>
  )
}
```

The pair that you pass is the fallback. A pair from `createMaterialTheme` works too.

| Where the app runs | The colors that the user sees |
| --- | --- |
| Android 12 and later | The system palette |
| Android 11 and earlier | Your themes |
| iOS and the web | Your themes |

## What the hook does

- It replaces only `colors`. The typography, shape, motion and other tokens of your themes stay.
- It keeps a color role that Android doesn't have. `shadow` and a role of your own stay as your theme sets them.
- It reads the palette in the first render, so the colors of your themes never show first.
- It reads the palette again each time the app comes back to the foreground.
- Light and dark mode stay with `ThemeProvider`.

## Exports

- `useDynamicTheme(pair)`: your light and dark themes with the system colors, or the pair that you gave
- `getSystemColors()`: the system colors as `{ light, dark }`, or `null` where no system palette exists
- `isDynamicColorAvailable()`: `true` when the device has a system palette
- `SystemColors` / `SystemColorPair`: the types of the colors

## Bundle size with Expo Router

Expo Router loads `@expo/ui` for `Stack.Toolbar` on Android when the package is installed. That adds about 320 KB to the Android bundle. The [theming guide](https://rootnative.org/ui/theming#bundle-size-with-expo-router) has a Metro rule that leaves it out.

## Docs

Full guide: https://rootnative.org/ui/theming#dynamic-color

LLM-optimized reference: https://rootnative.org/ui/llms-full.txt. Or read `node_modules/@rootnative/dynamic-color/llms.txt` for the exact installed version.

## License

MIT
