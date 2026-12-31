---
sidebar_position: 1
sidebar_label: SEO
description: The guide of @rootnative/seo moved to the docs of @rootnative/web, with tips for a Root Native UI app here.
---

# SEO for the web export

The guide of `@rootnative/seo` moved to the docs of `@rootnative/web`, where
the package lives now:

- [Why a web app is invisible](https://rootnative.org/web/seo/why/)
- [The checklist](https://rootnative.org/web/seo/checklist/)
- [API reference](https://rootnative.org/web/seo/api/)
- [Limits](https://rootnative.org/web/seo/limits/)

The package works on both web runtimes, so these steps don't change for a
Root Native UI app. Four tips are specific to the components:

- **Headings.** Pass `level` to `Typography`. It renders `<h1>` to `<h6>` on
  the web and announces a header on native, in place of `Heading` from
  `@rootnative/seo/react`. A display or headline variant with no `level` is a
  plain element on the web.
- **One `<h1>` per page.** The `AppBar` title is level 1 by default. Put your
  own headings at level 2 and below, or pass `titleLevel={2}` to the bar when
  a heading above it is the page heading.
- **Landmarks.** `AppBar` is the `banner`, and `NavigationBar`,
  `NavigationRail`, and the standard `NavigationDrawer` are `navigation`. The
  standard `SideSheet` is `complementary`. A bar inside `<main>` is a plain
  header, not a landmark. Pass `role` to change any of them.
- **The toolbar colour.** Call `useBrowserThemeColor` with the background of
  the theme:

  ```tsx
  import { useTheme } from '@rootnative/core'
  import type { MaterialTheme } from '@rootnative/material3/theme'
  import { useBrowserThemeColor } from '@rootnative/seo/react'

  export function BrowserThemeColor() {
    useBrowserThemeColor(useTheme<MaterialTheme>().colors.background)
    return null
  }
  ```
