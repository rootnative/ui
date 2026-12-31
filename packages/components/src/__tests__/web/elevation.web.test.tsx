/**
 * DOM-level regression net for **elevation** on web.
 *
 * Why this file exists: react-native-web does not render the classic
 * `shadowColor` / `shadowOffset` / `shadowOpacity` / `shadowRadius` /
 * `elevation` keys at all — the only shadow the browser paints is a CSS
 * `box-shadow`. An elevation animation built from the native keys alone
 * therefore renders nothing on web while passing every native assertion, which
 * is the failure the whole `web/` project exists to catch.
 *
 * So: read the DOM. The elevated Card's shadow has to arrive as a real
 * `box-shadow` declaration on a real element.
 */
import { lightTheme } from '@rootnative/core/material'
import { elevationStyle } from '@rootnative/utils'
import { useEffect } from 'react'
import { Text } from 'react-native'
import { BottomAppBar } from '../../bottom-app-bar'
import { BottomSheet } from '../../bottom-sheet'
import { Button } from '../../button'
import { Card } from '../../card'
import { Chip } from '../../chip'
import { Dialog } from '../../dialog'
import {
  elevationBoxShadow,
  elevationShadowConfig,
} from '../../elevation-shadow'
import { FAB } from '../../fab'
import { FABMenu } from '../../fab-menu'
import { IconButton } from '../../icon-button'
import { Menu } from '../../menu'
import { NavigationBar } from '../../navigation-bar'
import { NavigationDrawer } from '../../navigation-drawer'
import { PortalHost } from '../../portal/PortalHost'
import { SideSheet } from '../../side-sheet'
import { SnackbarProvider, useSnackbar } from '../../snackbar'
import { Toolbar } from '../../toolbar'
import { Tooltip } from '../../tooltip'
import { renderWeb } from './render-web'

/** Every element carrying a non-empty inline `box-shadow`. */
function boxShadows(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('*'))
    .map((node) => node.style.boxShadow)
    .filter((value) => value !== '' && value !== 'none')
}

it('renders the interactive elevated Card shadow as a CSS box-shadow', () => {
  const { container } = renderWeb(
    <Card onPress={() => {}}>
      <Text>Elevated</Text>
    </Card>,
  )

  // Exactly one shadow surface, at the level 1 rest token: `useShadow` emits
  // px lengths and an interpolated rgba colour, so match on shape rather than
  // on the theme's own string form.
  const shadows = boxShadows(container)
  expect(shadows).toHaveLength(1)
  expect(shadows[0]).toMatch(/^0px 1px 2px 0px rgba\(0, 0, 0, 0\.16\d*\)$/)
})

// The non-interactive path has no carrier — it keeps the shadow on the
// container and moves the clip to an inner view instead. Web never had the iOS
// clipping bug, so this asserts the fix did not cost the shadow on the platform
// where it always worked.
//
// It needs a different reader, and the difference is an RNW translation fact
// worth having written down: a carrier's shadow comes from `useShadow`, so it is
// a *dynamic* style and RNW leaves it inline, where `boxShadows` above finds it.
// This one comes from `StyleSheet.create`, which RNW compiles into an atomic CSS
// class — `node.style.boxShadow` is empty and only the computed style resolves
// it. Reading inline here would have reported a missing shadow on a card that
// paints one perfectly well.
it('renders the non-interactive elevated Card shadow as a CSS box-shadow', () => {
  const { container } = renderWeb(
    <Card>
      <Text>Elevated</Text>
    </Card>,
  )

  const computed = Array.from(container.querySelectorAll<HTMLElement>('*'))
    .map((node) => getComputedStyle(node).boxShadow)
    .filter((value) => value !== '' && value !== 'none')

  // The class-based form carries three lengths (no explicit spread), unlike the
  // inline form the carrier emits.
  expect(computed).toEqual(['0px 1px 2px rgba(0, 0, 0, 0.16)'])
})

// A filled card rests at level 0 and rises to level 1 on hover, so its carrier
// is mounted from the start. At rest the only shadow it paints is the level-0
// token, which is fully transparent.
it('paints only a transparent level-0 shadow for a filled Card at rest', () => {
  const { container } = renderWeb(
    <Card onPress={() => {}} variant="filled">
      <Text>Filled</Text>
    </Card>,
  )
  expect(boxShadows(container)).toEqual(['0px 0px 0px 0px rgba(0, 0, 0, 0)'])
})

// The other three components on the same mechanism. Levels differ (the FAB
// rests at level 3), so each is matched against its own rest token.
it.each([
  {
    name: 'Button',
    ui: <Button variant="elevated">Elevated</Button>,
    shadow: /^0px 1px 2px 0px rgba\(0, 0, 0, 0\.16\d*\)$/,
  },
  {
    name: 'Chip',
    ui: <Chip elevated>Assist</Chip>,
    shadow: /^0px 1px 2px 0px rgba\(0, 0, 0, 0\.16\d*\)$/,
  },
  {
    name: 'FAB',
    ui: <FAB icon="plus" accessibilityLabel="Add" />,
    shadow: /^0px 4px 8px 0px rgba\(0, 0, 0, 0\.24\d*\)$/,
  },
  {
    // The FAB of the menu, open: its items rest at level 0.
    name: 'FABMenu',
    ui: (
      <FABMenu icon="plus" accessibilityLabel="Actions" defaultOpen>
        <FABMenu.Item icon="reply" label="Reply" />
      </FABMenu>
    ),
    shadow: /^0px 4px 8px 0px rgba\(0, 0, 0, 0\.24\d*\)$/,
  },
])('renders the $name elevation as a CSS box-shadow', ({ ui, shadow }) => {
  const { container } = renderWeb(ui)
  const shadows = boxShadows(container)
  expect(shadows).toHaveLength(1)
  expect(shadows[0]).toMatch(shadow)
})

function SnackbarOnMount() {
  const snackbar = useSnackbar()
  useEffect(() => {
    snackbar.show({ message: 'Saved', duration: 'indefinite' })
  }, [snackbar])
  return null
}

/** Class-based shadows resolve only through the computed style. */
function computedBoxShadows(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>('*'))
    .map((node) => getComputedStyle(node).boxShadow)
    .filter((value) => value !== '' && value !== 'none')
}

// The surfaces that take their elevation statically through `elevationStyle`.
// `StyleSheet.create` compiles the shadow into an atomic class, so this reads
// the computed style, as the non-interactive Card test above does.
it.each([
  {
    name: 'Menu',
    ui: (
      <PortalHost>
        <Menu visible anchor={null} onDismiss={() => {}}>
          <Menu.Item label="Edit" />
        </Menu>
      </PortalHost>
    ),
    level: lightTheme.elevation.level2,
  },
  {
    name: 'Menu (vertical, one group)',
    ui: (
      <PortalHost>
        <Menu visible anchor={null} onDismiss={() => {}} variant="vertical">
          <Menu.Group label="Sort by">
            <Menu.Item label="Name" />
          </Menu.Group>
        </Menu>
      </PortalHost>
    ),
    level: lightTheme.elevation.level2,
  },
  {
    name: 'Dialog',
    ui: (
      <PortalHost>
        <Dialog visible onDismiss={() => {}}>
          <Dialog.Title>Title</Dialog.Title>
        </Dialog>
      </PortalHost>
    ),
    level: lightTheme.elevation.level3,
  },
  {
    name: 'Snackbar',
    ui: (
      <PortalHost>
        <SnackbarProvider>
          <SnackbarOnMount />
        </SnackbarProvider>
      </PortalHost>
    ),
    level: lightTheme.elevation.level3,
  },
  {
    name: 'Tooltip (rich)',
    ui: (
      <PortalHost>
        <Tooltip visible variant="rich" anchor={null} onDismiss={() => {}}>
          Rich
        </Tooltip>
      </PortalHost>
    ),
    level: lightTheme.elevation.level2,
  },
  {
    name: 'BottomSheet',
    ui: (
      <PortalHost>
        <BottomSheet visible onDismiss={() => {}}>
          <Text>Sheet</Text>
        </BottomSheet>
      </PortalHost>
    ),
    level: lightTheme.elevation.level1,
  },
  {
    name: 'NavigationDrawer (modal)',
    ui: (
      <PortalHost>
        <NavigationDrawer variant="modal" visible onDismiss={() => {}}>
          <NavigationDrawer.Item value="home" label="Home" />
        </NavigationDrawer>
      </PortalHost>
    ),
    level: lightTheme.elevation.level1,
  },
  {
    name: 'SideSheet (modal)',
    ui: (
      <PortalHost>
        <SideSheet visible onDismiss={() => {}}>
          <Text>Sheet</Text>
        </SideSheet>
      </PortalHost>
    ),
    level: lightTheme.elevation.level1,
  },
  {
    name: 'NavigationBar',
    ui: (
      <NavigationBar
        items={[
          { value: 'home', label: 'Home', icon: 'home-outline' },
          { value: 'search', label: 'Search', icon: 'magnify' },
        ]}
      />
    ),
    level: lightTheme.elevation.level2,
  },
  {
    // The FAB inside is flat, so the bar is the one box-shadow.
    name: 'BottomAppBar',
    ui: (
      <BottomAppBar
        actions={[{ icon: 'magnify', accessibilityLabel: 'Search' }]}
        fab={{ icon: 'plus', accessibilityLabel: 'Add' }}
      />
    ),
    level: lightTheme.elevation.level2,
  },
  {
    // The standard icon button inside is flat, so the toolbar is the one
    // box-shadow.
    name: 'Toolbar',
    ui: (
      <Toolbar>
        <IconButton
          variant="standard"
          icon="format-bold"
          accessibilityLabel="Bold"
        />
      </Toolbar>
    ),
    level: lightTheme.elevation.level3,
  },
])('renders the $name elevation as a CSS box-shadow', ({ ui, level }) => {
  const { container } = renderWeb(ui)
  expect(computedBoxShadows(container)).toEqual([elevationBoxShadow(level)])
})

it('renders a box-shadow on each group of a vertical menu, and none on the menu surface', () => {
  const { container } = renderWeb(
    <PortalHost>
      <Menu visible anchor={null} onDismiss={() => {}} variant="vertical">
        <Menu.Group label="Sort by">
          <Menu.Item label="Name" />
        </Menu.Group>
        <Menu.Group>
          <Menu.Item label="Archive" />
        </Menu.Group>
      </Menu>
    </PortalHost>,
  )
  const shadow = elevationBoxShadow(lightTheme.elevation.level2)
  expect(computedBoxShadows(container)).toEqual([shadow, shadow])
  const groups = Array.from(
    container.querySelectorAll<HTMLElement>('[role="group"]'),
  )
  expect(groups.map((group) => getComputedStyle(group).boxShadow)).toEqual([
    shadow,
    shadow,
  ])
})

it('renders a level-1 box-shadow on a toolbar with a FAB, and one on the FAB', () => {
  const { container } = renderWeb(
    <Toolbar fab={{ icon: 'plus', accessibilityLabel: 'Add' }}>
      <IconButton
        variant="standard"
        icon="format-bold"
        accessibilityLabel="Bold"
      />
    </Toolbar>,
  )
  // Both shadows ride carriers, so `useShadow` writes them inline, with the
  // spread term.
  const shadows = boxShadows(container)
  expect(shadows).toHaveLength(2)
  for (const shadow of shadows) {
    expect(shadow).toMatch(/^0px 1px 2px 0px rgba\(0, 0, 0, 0\.16\d*\)$/)
  }
})

it('renders no box-shadow on a FAB with elevated={false}', () => {
  const { container } = renderWeb(
    <FAB icon="plus" accessibilityLabel="Add" elevated={false} />,
  )
  expect(boxShadows(container)).toHaveLength(0)
  expect(computedBoxShadows(container)).toHaveLength(0)
})

/**
 * The web half of the `elevationShadowConfig` contract. The native half is in
 * `../elevation.test.tsx`; this project is the only place `Platform.OS` is
 * `'web'`, so it is the only place the CSS branch is reachable.
 *
 * The exclusion matters in both directions. Emitting the `shadow*` keys here
 * would render nothing at all (react-native-web drops them, which is why this
 * file exists); emitting them *alongside* `boxShadow` would paint two shadows
 * on RN 0.76+ new-architecture native.
 */
it('gives the web branch boxShadow and none of the shadow* keys', () => {
  const config = elevationShadowConfig(lightTheme.elevation.level2)

  expect(config).toEqual({
    boxShadow: elevationBoxShadow(lightTheme.elevation.level2),
  })
  for (const key of [
    'shadowColor',
    'shadowOffset',
    'shadowOpacity',
    'shadowRadius',
    'elevation',
  ]) {
    expect(config).not.toHaveProperty(key)
  }
})

it('paints a static web shadow in the color of the level', () => {
  const level = { ...lightTheme.elevation.level2, shadowColor: '#1A73E8' }
  const { shadowOffset, shadowRadius, shadowOpacity } = level
  const shadow = `${shadowOffset.width}px ${shadowOffset.height}px ${shadowRadius}px rgba(26, 115, 232, ${shadowOpacity})`

  expect(elevationStyle(level)).toEqual({ boxShadow: shadow })
  expect(elevationShadowConfig(level)).toEqual({ boxShadow: shadow })
})
