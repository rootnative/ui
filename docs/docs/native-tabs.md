---
sidebar_position: 5
description: Use the system tab bar of Expo Router with Root Native UI screens — the theme colors, the space at the bottom, the overlays above the bar, and the limits.
---

# System tab bar

With the [native tabs](https://docs.expo.dev/router/advanced/native-tabs/) of
Expo Router, iOS and Android draw their own tab bar, and Root Native UI draws
your screens. This page shows how to color the bar from your theme, and how to
keep a `FAB`, a `Snackbar` and your content clear of it.

We tested this page with Expo SDK 58 on iOS 18, on Android 16 and on the web.
What it says about iOS 26 comes from the docs of Expo and
`react-native-screens`.

## Pick a tab bar

| | System tab bar | [`NavigationBar`](./components/navigation-bar.mdx) |
|---|---|---|
| Look | Each platform has its own, such as Liquid Glass on iOS 26 | The same Material Design 3 bar on each platform |
| Colors | iOS 26 and later draw the background themselves | Every color comes from your theme |
| Number of tabs | At most 5 on Android. A sixth tab throws an error | No limit. MD3 recommends 3 to 5 |
| Web | A row of labels at the top, with no icons | The same bar as on a phone |
| Works with | Expo Router | Any navigator, or none |

Use the system tab bar when your app must feel like the other apps on the
phone. Use `NavigationBar` when your app must look the same on each platform,
or when people also use it on the web.

## Install

Native tabs are a part of Expo Router. On Android, an `md` icon also needs
`expo-symbols`. Without this package, the icon throws an error.

```bash
npx expo install expo-symbols
```

The import path depends on your Expo SDK:

| Expo SDK | Path |
|---|---|
| 58 and later | `expo-router/native-tabs` |
| 57 | `expo-router/unstable-native-tabs` |

## Color the bar

Read the colors with `useTheme()` and give them to `NativeTabs`:

```tsx title="app/(tabs)/_layout.tsx"
import { useTheme } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { NativeTabs } from 'expo-router/native-tabs'

export default function TabLayout() {
  const { colors } = useTheme<MaterialTheme>()

  return (
    <NativeTabs
      tintColor={colors.primary}
      iconColor={colors.onSurfaceVariant}
      labelStyle={{ color: colors.onSurfaceVariant }}
      backgroundColor={colors.surfaceContainer}
      indicatorColor={colors.secondaryContainer}
      disableTransparentOnScrollEdge
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon sf="gear" md="settings" />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  )
}
```

The colors change with the theme, in light and in dark. Each prop has its own
job:

| Prop | What it colors | Where it works |
|---|---|---|
| `tintColor` | The icon and the label of the active tab | Each platform |
| `iconColor` | The icons of the other tabs | Android, and iOS 18 and earlier |
| `labelStyle` | The labels of the other tabs | Each platform |
| `backgroundColor` | The bar | Android, the web, and iOS 18 and earlier |
| `indicatorColor` | The shape behind the active tab | Android and the web |
| `disableTransparentOnScrollEdge` | Keeps the color of the bar at the end of the scroll | iOS 18 and earlier |

Set all of them. Without these props, Android takes the colors from the palette
of the system, and the web uses a grey label that is hard to read.

With 4 or 5 tabs, Android shows only the label of the active tab. To show each
label, add `labelVisibilityMode="labeled"`.

### Color the screens too

On iOS 26 and later, the bar is see-through, and it takes its look from the
content behind it. So a dark bar needs a dark screen. `setMode('dark')` changes
your screens, but it can't change the bar directly.

The background of a screen comes from the navigation theme. Map it from your
theme as in
[With Expo Router and React Navigation](./theming.md#with-expo-router-and-react-navigation),
way 2. Put that `NavigationTheme` above the tabs, in the root layout.

## Keep the content clear of the bar

Each platform handles the space at the bottom in its own way:

| | What the platform does | `useSafeAreaInsets().bottom` in a tab |
|---|---|---|
| iOS | Your screen goes behind the bar. iOS adds the space only to a `ScrollView` that is the first view of the screen | The bar and the home indicator |
| Android | Your screen ends above the bar | The system bar only, which your screen already clears |
| Web | The bar floats over the top of your screen | 0 |

An overlay has the same problem. With one `PortalHost` at the root of the app,
a `Snackbar` covers the tab bar.

One small component solves both. It gives each tab its own `PortalHost` and
`SnackbarProvider`, and it corrects the bottom inset on Android:

```tsx title="components/TabScreen.tsx"
import { PortalHost, SnackbarProvider } from '@rootnative/material3'
import type { ReactNode } from 'react'
import { Platform } from 'react-native'
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from 'react-native-safe-area-context'

export function TabScreen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  // On Android, the screen already ends above the tab bar.
  const bottom = Platform.OS === 'android' ? 0 : insets.bottom

  return (
    <SafeAreaInsetsContext.Provider value={{ ...insets, bottom }}>
      <PortalHost>
        <SnackbarProvider>{children}</SnackbarProvider>
      </PortalHost>
    </SafeAreaInsetsContext.Provider>
  )
}
```

Wrap the screen of each tab in it. Keep the content in a component of its own,
because `useSnackbar()` and `useSafeAreaInsets()` must run below `TabScreen`:

```tsx title="app/(tabs)/index.tsx"
import {
  FAB,
  FAB_SIZES,
  ListItem,
  snackbarOffsetFor,
  useSnackbar,
  useSnackbarOffset,
} from '@rootnative/material3'
import { Platform, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { TabScreen } from '../../components/TabScreen'

const NOTES = Array.from({ length: 20 }, (_, index) => `Note ${index + 1}`)

function Home() {
  const insets = useSafeAreaInsets()
  const snackbar = useSnackbar()
  // Lifts the snackbar above the FAB.
  useSnackbarOffset(snackbarOffsetFor(FAB_SIZES.baseline))

  return (
    <>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingTop: Platform.select({
            android: insets.top,
            web: 72,
            default: 0,
          }),
        }}
      >
        {NOTES.map((note) => (
          <ListItem key={note} headlineText={note} />
        ))}
      </ScrollView>
      <FAB
        icon="plus"
        accessibilityLabel="Add a note"
        onPress={() => snackbar.show({ message: 'Note added' })}
        style={{ position: 'absolute', end: 16, bottom: insets.bottom + 16 }}
      />
    </>
  )
}

export default function HomeScreen() {
  return (
    <TabScreen>
      <Home />
    </TabScreen>
  )
}
```

- **The scroll view.** `contentInsetAdjustmentBehavior="automatic"` adds the
  space at the top and at the bottom on iOS, also inside a wrapper. Android
  adds nothing at the top, so `paddingTop` does it. On the web, the bar ends 64
  px below the top of the page, and 72 clears it.
- **An `AppBar` at the top.** Set `insetTop` on it, put it above the
  `ScrollView`, and leave out `paddingTop` on Android.
- **The FAB.** `insets.bottom + 16` puts it 16 above the bar on each platform.
- **A screen with no scroll view.** Give its container
  `paddingBottom: insets.bottom`. Without it, the last line sits behind the bar
  on iOS.

Keep the `ScrollView` before the `FAB`. A tap on the active tab scrolls the
content to the top on iOS, and iOS looks for the first scroll view.

Don't write the height of the bar as a number. It changes with the platform,
the orientation and the text size of the user.

### Sheets and dialogs

In a `TabScreen`, a `BottomSheet` or a `Dialog` covers the screen, but not the
tab bar. The user can still go to another tab.

To cover the bar too, render the sheet or the dialog above the tabs, in the
root layout. It then uses the `PortalHost` at the root of the app. Keep that
host: [Portal](./components/portal.mdx#setup) shows how to set it up.
