import { render, screen, within } from '@testing-library/react-native'
import type { ReactElement, ReactNode } from 'react'
import { Text, View } from 'react-native'
import { ThemeProvider, useIconResolver, useTheme } from '../index'
import type { IconResolver } from '../index'
import { Portal, PORTAL_LAYERS, PortalHost } from '../portal'
import { darkTheme, lightTheme } from '../test-support/themes'

function renderInTheme(ui: ReactElement) {
  return render(ui, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <ThemeProvider theme={lightTheme}>{children}</ThemeProvider>
    ),
  })
}

/** Tree order of every `layer-*` testID currently rendered. */
function stackOrder() {
  return screen.getAllByTestId(/^layer-/).map((node) => node.props.testID)
}

describe('Portal', () => {
  it('renders children inside the host', async () => {
    renderInTheme(
      <PortalHost>
        <Text>app</Text>
        <Portal>
          <Text>portal-child</Text>
        </Portal>
      </PortalHost>,
    )
    expect(await screen.findByText('portal-child')).toBeTruthy()
    expect(screen.getByText('app')).toBeTruthy()
  })

  it('removes children when Portal unmounts', async () => {
    const { rerender } = renderInTheme(
      <PortalHost>
        <Portal>
          <Text>visible</Text>
        </Portal>
      </PortalHost>,
    )
    expect(await screen.findByText('visible')).toBeTruthy()
    rerender(
      <PortalHost>
        <Text>app</Text>
      </PortalHost>,
    )
    expect(screen.queryByText('visible')).toBeNull()
  })

  it('updates content when Portal children change', async () => {
    const { rerender } = renderInTheme(
      <PortalHost>
        <Portal>
          <Text>first</Text>
        </Portal>
      </PortalHost>,
    )
    expect(await screen.findByText('first')).toBeTruthy()
    rerender(
      <PortalHost>
        <Portal>
          <Text>second</Text>
        </Portal>
      </PortalHost>,
    )
    expect(await screen.findByText('second')).toBeTruthy()
    expect(screen.queryByText('first')).toBeNull()
  })

  it('renders multiple Portals in mount order', async () => {
    renderInTheme(
      <PortalHost>
        <Portal>
          <Text>first</Text>
        </Portal>
        <Portal>
          <Text>second</Text>
        </Portal>
      </PortalHost>,
    )
    expect(await screen.findByText('first')).toBeTruthy()
    expect(await screen.findByText('second')).toBeTruthy()
  })

  it('renders inline with a dev error when no PortalHost ancestor', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    renderInTheme(
      <Portal>
        <Text>fallback</Text>
      </Portal>,
    )
    expect(screen.getByText('fallback')).toBeTruthy()
    expect(errorSpy).toHaveBeenCalled()
    errorSpy.mockRestore()
  })
})

describe('Portal priority', () => {
  it('stacks higher priority above lower regardless of mount order', async () => {
    renderInTheme(
      <PortalHost>
        <Portal priority={PORTAL_LAYERS.tooltip}>
          <Text testID="layer-tooltip">tooltip</Text>
        </Portal>
        <Portal priority={PORTAL_LAYERS.sheet}>
          <Text testID="layer-sheet">sheet</Text>
        </Portal>
        <Portal priority={PORTAL_LAYERS.dialog}>
          <Text testID="layer-dialog">dialog</Text>
        </Portal>
      </PortalHost>,
    )
    await screen.findByTestId('layer-sheet')
    expect(stackOrder()).toEqual([
      'layer-sheet',
      'layer-dialog',
      'layer-tooltip',
    ])
  })

  it('breaks priority ties by mount order', async () => {
    renderInTheme(
      <PortalHost>
        <Portal priority={PORTAL_LAYERS.dialog}>
          <Text testID="layer-a">a</Text>
        </Portal>
        <Portal priority={PORTAL_LAYERS.dialog}>
          <Text testID="layer-b">b</Text>
        </Portal>
      </PortalHost>,
    )
    await screen.findByTestId('layer-a')
    expect(stackOrder()).toEqual(['layer-a', 'layer-b'])
  })

  it('treats a portal with no priority as the bottom layer', async () => {
    renderInTheme(
      <PortalHost>
        <Portal priority={PORTAL_LAYERS.sheet}>
          <Text testID="layer-sheet">sheet</Text>
        </Portal>
        <Portal>
          <Text testID="layer-default">default</Text>
        </Portal>
      </PortalHost>,
    )
    await screen.findByTestId('layer-default')
    expect(stackOrder()).toEqual(['layer-default', 'layer-sheet'])
  })

  it('keeps a portal in place across a priority change', async () => {
    const { rerender } = renderInTheme(
      <PortalHost>
        <Portal priority={PORTAL_LAYERS.sheet}>
          <Text testID="layer-moving">moving</Text>
        </Portal>
        <Portal priority={PORTAL_LAYERS.dialog}>
          <Text testID="layer-fixed">fixed</Text>
        </Portal>
      </PortalHost>,
    )
    await screen.findByTestId('layer-moving')
    expect(stackOrder()).toEqual(['layer-moving', 'layer-fixed'])

    rerender(
      <PortalHost>
        <Portal priority={PORTAL_LAYERS.menu}>
          <Text testID="layer-moving">moving</Text>
        </Portal>
        <Portal priority={PORTAL_LAYERS.dialog}>
          <Text testID="layer-fixed">fixed</Text>
        </Portal>
      </PortalHost>,
    )
    expect(stackOrder()).toEqual(['layer-fixed', 'layer-moving'])
  })

  it('orders the built-in layers sheet < dialog < snackbar < menu < tooltip', () => {
    const { sheet, dialog, snackbar, menu, tooltip } = PORTAL_LAYERS
    expect([sheet, dialog, snackbar, menu, tooltip]).toEqual(
      [sheet, dialog, snackbar, menu, tooltip].slice().sort((a, b) => a - b),
    )
  })
})

describe('Portal hosts', () => {
  it('renders into a named host instead of the root overlay', async () => {
    renderInTheme(
      <PortalHost>
        <View testID="slot">
          <PortalHost name="snackbar" />
        </View>
        <Portal hostName="snackbar">
          <Text>queued</Text>
        </Portal>
      </PortalHost>,
    )
    const queued = await screen.findByText('queued')
    expect(queued).toBeTruthy()
    expect(within(screen.getByTestId('slot')).getByText('queued')).toBeTruthy()
  })

  it('keeps unrelated portals out of a named host', async () => {
    renderInTheme(
      <PortalHost>
        <View testID="slot">
          <PortalHost name="snackbar" />
        </View>
        <Portal>
          <Text>root-overlay</Text>
        </Portal>
      </PortalHost>,
    )
    await screen.findByText('root-overlay')
    expect(
      within(screen.getByTestId('slot')).queryByText('root-overlay'),
    ).toBeNull()
  })

  it('falls back to the default host when the named host is not mounted', async () => {
    renderInTheme(
      <PortalHost>
        <View testID="slot" />
        <Portal hostName="not-mounted">
          <Text>orphan</Text>
        </Portal>
      </PortalHost>,
    )
    expect(await screen.findByText('orphan')).toBeTruthy()
    expect(within(screen.getByTestId('slot')).queryByText('orphan')).toBeNull()
  })

  it('moves a fallen-back portal once its host mounts', async () => {
    const { rerender } = renderInTheme(
      <PortalHost>
        <View testID="slot" />
        <Portal hostName="snackbar">
          <Text>message</Text>
        </Portal>
      </PortalHost>,
    )
    await screen.findByText('message')
    expect(within(screen.getByTestId('slot')).queryByText('message')).toBeNull()

    rerender(
      <PortalHost>
        <View testID="slot">
          <PortalHost name="snackbar" />
        </View>
        <Portal hostName="snackbar">
          <Text>message</Text>
        </Portal>
      </PortalHost>,
    )
    expect(within(screen.getByTestId('slot')).getByText('message')).toBeTruthy()
  })

  it('returns portals to the default host when the named host unmounts', async () => {
    const { rerender } = renderInTheme(
      <PortalHost>
        <View testID="slot">
          <PortalHost name="snackbar" />
        </View>
        <Portal hostName="snackbar">
          <Text>message</Text>
        </Portal>
      </PortalHost>,
    )
    expect(
      await within(screen.getByTestId('slot')).findByText('message'),
    ).toBeTruthy()

    rerender(
      <PortalHost>
        <View testID="slot" />
        <Portal hostName="snackbar">
          <Text>message</Text>
        </Portal>
      </PortalHost>,
    )
    expect(screen.getByText('message')).toBeTruthy()
    expect(within(screen.getByTestId('slot')).queryByText('message')).toBeNull()
  })

  it('dev-errors when a named host has no enclosing root host', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    renderInTheme(
      <PortalHost name="snackbar">
        <Text>app</Text>
      </PortalHost>,
    )
    expect(screen.getByText('app')).toBeTruthy()
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('has no enclosing'),
    )
    errorSpy.mockRestore()
  })
})

describe('Portal theme scope', () => {
  const nestedResolver: IconResolver = (name) => <Text>nested:{name}</Text>

  function Probe({ id }: { id: string }) {
    const theme = useTheme()
    const resolver = useIconResolver()
    return (
      <>
        <Text testID={`${id}-primary`}>{theme.colors.primary}</Text>
        {resolver ? resolver('star', { size: 16 }) : null}
      </>
    )
  }

  it('renders the content with the providers of the call site', async () => {
    renderInTheme(
      <PortalHost>
        <Probe id="root" />
        <ThemeProvider theme={darkTheme} iconResolver={nestedResolver}>
          <Portal>
            <Probe id="portal" />
          </Portal>
        </ThemeProvider>
      </PortalHost>,
    )

    expect(await screen.findByTestId('portal-primary')).toBeTruthy()
    expect(screen.getByTestId('portal-primary').props.children).toBe(
      darkTheme.colors.primary,
    )
    expect(screen.getByTestId('root-primary').props.children).toBe(
      lightTheme.colors.primary,
    )
    expect(screen.getByText('nested:star')).toBeTruthy()
  })

  it('follows a theme change at the call site', async () => {
    const { rerender } = renderInTheme(
      <PortalHost>
        <ThemeProvider theme={lightTheme}>
          <Portal>
            <Probe id="portal" />
          </Portal>
        </ThemeProvider>
      </PortalHost>,
    )
    expect(await screen.findByTestId('portal-primary')).toBeTruthy()

    rerender(
      <PortalHost>
        <ThemeProvider theme={darkTheme}>
          <Portal>
            <Probe id="portal" />
          </Portal>
        </ThemeProvider>
      </PortalHost>,
    )

    expect((await screen.findByTestId('portal-primary')).props.children).toBe(
      darkTheme.colors.primary,
    )
  })
})
