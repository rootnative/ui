import { ThemeProvider } from '@rootnative/core'
import type { BaseTheme } from '@rootnative/core'
import { lightTheme } from '@rootnative/core/material'
import {
  __resetWarnOnceForTests,
  renderWithTheme,
} from '@rootnative/utils/test'
import { render, screen } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { StyleSheet, Text } from 'react-native'
import { AppBar } from '../appbar'
import { Avatar } from '../avatar'
import { Badge } from '../badge'
import { BottomAppBar } from '../bottom-app-bar'
import { BottomSheet } from '../bottom-sheet'
import { Button } from '../button'
import { ButtonGroup } from '../button-group'
import { Card } from '../card'
import { Carousel } from '../carousel'
import { Checkbox } from '../checkbox'
import { Chip } from '../chip'
import { Dialog } from '../dialog'
import { Divider } from '../divider'
import { FAB } from '../fab'
import { Icon } from '../icon'
import { IconButton } from '../icon-button'
import { Layout } from '../layout'
import { List, ListItem } from '../list'
import { LoadingIndicator } from '../loading-indicator'
import { Menu } from '../menu'
import { NavigationBar } from '../navigation-bar'
import { NavigationDrawer } from '../navigation-drawer'
import { NavigationRail } from '../navigation-rail'
import { PortalHost } from '../portal'
import { CircularProgress, LinearProgress } from '../progress'
import { Radio } from '../radio'
import { SearchBar } from '../search-bar'
import { SearchView } from '../search-view'
import { SideSheet } from '../side-sheet'
import { Skeleton } from '../skeleton'
import { Slider } from '../slider'
import { SplitButton } from '../split-button'
import { Switch } from '../switch'
import { Tabs } from '../tabs'
import { TextField } from '../text-field'
import { Toolbar } from '../toolbar'
import { Tooltip } from '../tooltip'
import { Typography } from '../typography'

/**
 * A theme with its own role names and no MD3 token group is valid for
 * `ThemeProvider`, and it is for the app's own components. A library component
 * that gets it must say so, and must not throw a `TypeError` that doesn't name
 * the theme.
 */
const bareTheme: BaseTheme = {
  colors: { background: '#101010', text: '#1A1A1A', accent: '#FF6B00' },
  typography: {
    body: {
      fontFamily: 'Inter',
      fontSize: 16,
      fontWeight: '400',
      lineHeight: 24,
      letterSpacing: 0,
    },
  },
}

/** The MD3 groups, with role names of its own. */
const ownRolesTheme: BaseTheme = {
  ...bareTheme,
  shape: lightTheme.shape,
  spacing: lightTheme.spacing,
  stateLayer: lightTheme.stateLayer,
  elevation: lightTheme.elevation,
  motion: lightTheme.motion,
}

const ITEMS = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
]
const NAV_ITEMS = [
  { value: 'a', label: 'A', icon: 'home-outline' },
  { value: 'b', label: 'B', icon: 'magnify' },
]
const noop = () => {}

const CASES: { name: string; ui: ReactElement }[] = [
  { name: 'Typography', ui: <Typography>Text</Typography> },
  { name: 'Layout', ui: <Layout /> },
  { name: 'Button', ui: <Button>OK</Button> },
  { name: 'ButtonGroup', ui: <ButtonGroup items={ITEMS} /> },
  {
    name: 'SplitButton',
    ui: <SplitButton trailingAccessibilityLabel="More">Save</SplitButton>,
  },
  {
    name: 'IconButton',
    ui: <IconButton icon="plus" accessibilityLabel="Add" />,
  },
  { name: 'Icon', ui: <Icon source="plus" /> },
  { name: 'AppBar', ui: <AppBar title="Home" /> },
  {
    name: 'AppBar large',
    ui: <AppBar title="Home" variant="large" subtitle="Sub" />,
  },
  {
    name: 'BottomAppBar',
    ui: (
      <BottomAppBar actions={[{ icon: 'magnify', accessibilityLabel: 'Go' }]} />
    ),
  },
  {
    name: 'Toolbar',
    ui: (
      <Toolbar colorStyle="vibrant">
        <IconButton
          variant="standard"
          icon="magnify"
          accessibilityLabel="Go"
          selected
        />
      </Toolbar>
    ),
  },
  {
    name: 'Toolbar docked',
    ui: (
      <Toolbar variant="docked">
        <IconButton variant="standard" icon="magnify" accessibilityLabel="Go" />
      </Toolbar>
    ),
  },
  {
    name: 'Card',
    ui: (
      <Card>
        <Text>Body</Text>
      </Card>
    ),
  },
  { name: 'Chip', ui: <Chip>Tag</Chip> },
  { name: 'Checkbox', ui: <Checkbox value={false} onValueChange={noop} /> },
  { name: 'Radio', ui: <Radio value={false} onValueChange={noop} /> },
  { name: 'Switch', ui: <Switch value={false} onValueChange={noop} /> },
  { name: 'TextField', ui: <TextField label="Email" supportingText="Help" /> },
  { name: 'SearchBar', ui: <SearchBar placeholder="Search" /> },
  {
    name: 'SearchView',
    ui: <SearchView visible onDismiss={noop} placeholder="Search" />,
  },
  {
    name: 'Dialog',
    ui: (
      <Dialog visible onDismiss={noop}>
        <Dialog.Title>Title</Dialog.Title>
        <Dialog.Content>Body</Dialog.Content>
      </Dialog>
    ),
  },
  {
    name: 'BottomSheet',
    ui: (
      <BottomSheet visible onDismiss={noop}>
        <Text>Body</Text>
      </BottomSheet>
    ),
  },
  {
    name: 'SideSheet',
    ui: (
      <SideSheet visible onDismiss={noop} headline="Filters">
        <Text>Body</Text>
      </SideSheet>
    ),
  },
  { name: 'Divider', ui: <Divider /> },
  {
    name: 'Menu',
    ui: (
      <Menu visible anchor={null} onDismiss={noop}>
        <Menu.Item label="Edit" />
      </Menu>
    ),
  },
  {
    name: 'Menu vertical',
    ui: (
      <Menu visible anchor={null} onDismiss={noop} variant="vertical">
        <Menu.Group label="Sort by">
          <Menu.Item label="Name" />
        </Menu.Group>
      </Menu>
    ),
  },
  {
    name: 'Tooltip',
    ui: <Tooltip anchor={<Text>Info</Text>}>Save changes</Tooltip>,
  },
  { name: 'Tabs', ui: <Tabs items={ITEMS} /> },
  {
    name: 'Carousel',
    ui: <Carousel items={['a', 'b']} renderItem={() => null} />,
  },
  { name: 'NavigationBar', ui: <NavigationBar items={NAV_ITEMS} /> },
  { name: 'NavigationRail', ui: <NavigationRail items={NAV_ITEMS} /> },
  {
    name: 'NavigationDrawer',
    ui: (
      <NavigationDrawer visible onDismiss={noop} defaultValue="a">
        <NavigationDrawer.Item value="a" label="Inbox" icon="inbox" />
      </NavigationDrawer>
    ),
  },
  {
    name: 'List',
    ui: (
      <List>
        <ListItem headlineText="Row" supportingText="More" />
      </List>
    ),
  },
  {
    name: 'List (segmented)',
    ui: (
      <List variant="segmented">
        <ListItem headlineText="Row" selected onPress={noop} />
        <List.ItemContainer />
      </List>
    ),
  },
  { name: 'Avatar', ui: <Avatar label="john" /> },
  { name: 'Badge', ui: <Badge label={3} /> },
  { name: 'Slider', ui: <Slider defaultValue={0.5} /> },
  { name: 'LinearProgress', ui: <LinearProgress progress={0.5} /> },
  { name: 'CircularProgress', ui: <CircularProgress progress={0.5} /> },
  {
    name: 'LoadingIndicator',
    ui: <LoadingIndicator accessibilityLabel="Loading" />,
  },
  { name: 'Skeleton', ui: <Skeleton /> },
  { name: 'FAB', ui: <FAB icon="plus" label="Compose" /> },
]

describe('an app that gives no theme', () => {
  // The default theme of core warns at its first read, and it's one object for
  // the whole file. So one test renders every component.
  it('gets no warning from a component', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
    for (const { ui } of CASES) {
      const { unmount } = render(
        <ThemeProvider iconResolver={() => null}>
          <PortalHost>{ui}</PortalHost>
        </ThemeProvider>,
      )
      unmount()
    }
    const messages = warnSpy.mock.calls.map(([message]) => String(message))
    warnSpy.mockRestore()
    expect(messages.filter((text) => text.includes('useTheme'))).toEqual([])
  })
})

describe('a theme that is not an MD3 theme', () => {
  let errorSpy: jest.SpyInstance
  let warnSpy: jest.SpyInstance

  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
  })

  // The components take their defaults from `@rootnative/core/material`. The
  // same names in the root of core print a deprecation warning, and the app
  // can't fix one that comes from a component.
  afterEach(() => {
    const deprecations = warnSpy.mock.calls
      .map(([message]) => String(message))
      .filter((message) => message.includes('is deprecated'))
    errorSpy.mockRestore()
    warnSpy.mockRestore()
    expect(deprecations).toEqual([])
  })

  it.each(CASES)('$name renders with no token group', ({ ui }) => {
    expect(() =>
      renderWithTheme(<PortalHost>{ui}</PortalHost>, { theme: bareTheme }),
    ).not.toThrow()
  })

  it.each(CASES)('$name renders with role names of its own', ({ ui }) => {
    expect(() =>
      renderWithTheme(<PortalHost>{ui}</PortalHost>, { theme: ownRolesTheme }),
    ).not.toThrow()
  })

  it('names the cause, one time', () => {
    __resetWarnOnceForTests()
    // New objects: a theme that was resolved before is cached and is quiet.
    renderWithTheme(<Button>OK</Button>, { theme: { ...bareTheme } })
    renderWithTheme(<Chip>Tag</Chip>, { theme: { ...ownRolesTheme } })

    const warnings = errorSpy.mock.calls
      .map(([message]) => String(message))
      .filter((message) => message.includes('not a Material Design 3 theme'))
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('theming/#custom-design-systems')
  })

  it('stays quiet with the MD3 theme', () => {
    __resetWarnOnceForTests()
    renderWithTheme(<Button>OK</Button>)
    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('takes the MD3 default for every token, also for a role name that it knows', () => {
    renderWithTheme(<Layout />, { theme: bareTheme })
    expect(StyleSheet.flatten(screen.root.props.style)).toMatchObject({
      backgroundColor: lightTheme.colors.background,
    })

    renderWithTheme(<Divider testID="divider" />, { theme: bareTheme })
    expect(
      StyleSheet.flatten(screen.getByTestId('divider').props.style),
    ).toMatchObject({ backgroundColor: lightTheme.colors.outlineVariant })
  })
})
