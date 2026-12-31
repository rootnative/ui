import { lightTheme } from '@rootnative/core/material'
import { alphaColor } from '@rootnative/utils'
import {
  getStyle,
  renderSettled,
  renderWithTheme,
} from '@rootnative/utils/test'
import { fireEvent, screen, within } from '@testing-library/react-native'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Button } from '../button'
import { Dialog } from '../dialog'
import { PortalHost } from '../portal/PortalHost'
import { CircularProgress, LinearProgress } from '../progress'
import { Skeleton } from '../skeleton'

function renderDialog(ui: React.ReactElement) {
  return renderWithTheme(<PortalHost>{ui}</PortalHost>)
}

describe('Dialog', () => {
  it('renders nothing while not visible', () => {
    renderDialog(
      <Dialog visible={false} onDismiss={jest.fn()}>
        <Dialog.Title>Delete file?</Dialog.Title>
      </Dialog>,
    )
    expect(screen.queryByText('Delete file?')).toBeNull()
  })

  it('renders its slots when visible', async () => {
    renderDialog(
      <Dialog visible onDismiss={jest.fn()}>
        <Dialog.Icon icon="alert" />
        <Dialog.Title>Delete file?</Dialog.Title>
        <Dialog.Content>This cannot be undone.</Dialog.Content>
        <Dialog.Actions>
          <Button variant="text" onPress={jest.fn()}>
            Cancel
          </Button>
        </Dialog.Actions>
      </Dialog>,
    )

    expect(await screen.findByText('Delete file?')).toBeTruthy()
    expect(screen.getByText('This cannot be undone.')).toBeTruthy()
    expect(screen.getByText('Cancel')).toBeTruthy()
  })

  it('renders slots in MD3 order regardless of the order written', async () => {
    renderDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog">
        <Dialog.Actions>
          <Text>action</Text>
        </Dialog.Actions>
        <Dialog.Content>supporting</Dialog.Content>
        <Dialog.Title>headline</Dialog.Title>
      </Dialog>,
    )

    const surface = await screen.findByTestId('dialog')
    const order = within(surface)
      .getAllByText(/headline|supporting|action/)
      .map((node) => node.props.children)
    expect(order).toEqual(['headline', 'supporting', 'action'])
  })

  it('finds the slots inside a fragment, at each depth', async () => {
    const kind: string = 'reset'
    renderDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog">
        {kind === 'reset' ? (
          <>
            <Dialog.Actions>
              <Text>action</Text>
            </Dialog.Actions>
            <>
              <Dialog.Content>supporting</Dialog.Content>
            </>
            <Dialog.Title>headline</Dialog.Title>
          </>
        ) : null}
      </Dialog>,
    )

    const surface = await screen.findByTestId('dialog')
    expect(surface.props.accessibilityLabel).toBe('headline')
    const order = within(surface)
      .getAllByText(/headline|supporting|action/)
      .map((node) => node.props.children)
    expect(order).toEqual(['headline', 'supporting', 'action'])
  })

  it('treats unrecognised children as content', async () => {
    renderDialog(
      <Dialog visible onDismiss={jest.fn()}>
        <Text>bare child</Text>
      </Dialog>,
    )
    expect(await screen.findByText('bare child')).toBeTruthy()
  })

  it('wraps text with an expression in the supporting-text style', async () => {
    const tries = 2
    renderDialog(
      <Dialog visible onDismiss={jest.fn()}>
        <Dialog.Content>You guessed in {tries} tries</Dialog.Content>
      </Dialog>,
    )

    const text = await screen.findByText('You guessed in 2 tries')
    const style = StyleSheet.flatten(text.props.style)
    expect(style.color).toBe(lightTheme.colors.onSurfaceVariant)
    expect(style.fontSize).toBe(lightTheme.typography.bodyMedium.fontSize)
  })

  it('applies the MD3 basic container tokens', async () => {
    renderDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog">
        <Dialog.Title>Title</Dialog.Title>
      </Dialog>,
    )

    const style = StyleSheet.flatten(
      (await screen.findByTestId('dialog')).props.style,
    )
    expect(style.backgroundColor).toBe(lightTheme.colors.surfaceContainerHigh)
    expect(style.borderRadius).toBe(lightTheme.shape.cornerExtraLarge)
    expect(style.padding).toBe(24)
    expect(style.minWidth).toBe(280)
    expect(style.maxWidth).toBe(560)
  })

  it('honours the containerColor override', async () => {
    renderDialog(
      <Dialog
        visible
        onDismiss={jest.fn()}
        testID="dialog"
        containerColor="#FF0000"
      >
        <Dialog.Title>Title</Dialog.Title>
      </Dialog>,
    )
    const style = StyleSheet.flatten(
      (await screen.findByTestId('dialog')).props.style,
    )
    expect(style.backgroundColor).toBe('#FF0000')
  })

  it('reports itself as a modal dialog', async () => {
    renderDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog">
        <Dialog.Title>Title</Dialog.Title>
      </Dialog>,
    )
    const surface = await screen.findByTestId('dialog')
    expect(surface.props.role).toBe('dialog')
    expect(surface.props['aria-modal']).toBe(true)
  })

  it('escalates to alertdialog only when asked', async () => {
    renderDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog" role="alertdialog">
        <Dialog.Title>Delete everything?</Dialog.Title>
      </Dialog>,
    )
    const surface = await screen.findByTestId('dialog')
    expect(surface.props.role).toBe('alertdialog')
  })

  it('takes its accessible name from the headline', async () => {
    renderDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog">
        <Dialog.Title>Reset settings?</Dialog.Title>
        <Dialog.Content>This cannot be undone.</Dialog.Content>
      </Dialog>,
    )
    const surface = await screen.findByTestId('dialog')
    expect(surface.props.accessibilityLabel).toBe('Reset settings?')
  })

  it('takes its accessible name from a headline with an expression', async () => {
    const name = 'notes.txt'
    renderDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog">
        <Dialog.Title>Delete {name}?</Dialog.Title>
      </Dialog>,
    )
    const surface = await screen.findByTestId('dialog')
    expect(surface.props.accessibilityLabel).toBe('Delete notes.txt?')
  })

  it('prefers an explicit accessibilityLabel over the headline', async () => {
    renderDialog(
      <Dialog
        visible
        onDismiss={jest.fn()}
        testID="dialog"
        accessibilityLabel="Reset confirmation"
      >
        <Dialog.Title>Reset settings?</Dialog.Title>
      </Dialog>,
    )
    const surface = await screen.findByTestId('dialog')
    expect(surface.props.accessibilityLabel).toBe('Reset confirmation')
  })

  it('leaves the name to the consumer when the headline is not plain text', async () => {
    renderDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog">
        <Dialog.Title>
          <Text>Composed headline</Text>
        </Dialog.Title>
      </Dialog>,
    )
    const surface = await screen.findByTestId('dialog')
    expect(surface.props.accessibilityLabel).toBeUndefined()
  })

  it('dismisses on a scrim press', async () => {
    const onDismiss = jest.fn()
    renderDialog(
      <Dialog visible onDismiss={onDismiss}>
        <Dialog.Title>Title</Dialog.Title>
      </Dialog>,
    )
    fireEvent.press(await screen.findByLabelText('Close dialog'))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('does not dismiss on a scrim press when dismissable is false', async () => {
    const onDismiss = jest.fn()
    renderDialog(
      <Dialog visible onDismiss={onDismiss} dismissable={false}>
        <Dialog.Title>Title</Dialog.Title>
      </Dialog>,
    )
    await screen.findByText('Title')

    // The scrim stops being an accessibility affordance at all — there is no
    // dismiss action to announce.
    expect(screen.queryByLabelText('Close dialog')).toBeNull()

    const scrim = screen.UNSAFE_getByProps({
      accessibilityLabel: 'Close dialog',
    })
    expect(scrim.props.disabled).toBe(true)
    fireEvent.press(scrim)
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('paints the scrim once, at 32%', async () => {
    renderDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog">
        <Dialog.Title>Title</Dialog.Title>
      </Dialog>,
    )
    const layer = await screen.findByTestId('dialog-scrim')
    expect(getStyle(layer).backgroundColor).toBe(
      alphaColor(lightTheme.colors.scrim, 0.32),
    )

    // The press target inside the layer must stay transparent. A second 32%
    // layer composites to about 54%.
    const pressArea = screen.getByLabelText('Close dialog')
    expect(StyleSheet.flatten(pressArea.props.style).backgroundColor).toBe(
      undefined,
    )
  })

  it('caps the surface height and scrolls the content', async () => {
    renderDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog">
        <Dialog.Title>Title</Dialog.Title>
        <Dialog.Content>body</Dialog.Content>
        <Dialog.Actions>
          <Text>action</Text>
        </Dialog.Actions>
      </Dialog>,
    )
    const surface = await screen.findByTestId('dialog')
    expect(getStyle(surface).maxHeight).toBe('100%')

    const body = surface.findByType(ScrollView)
    expect(within(body).getByText('body')).toBeTruthy()
    // Headline and actions stay outside the scrolling body.
    expect(within(body).queryByText('Title')).toBeNull()
    expect(within(body).queryByText('action')).toBeNull()
    expect(StyleSheet.flatten(body.props.style)).toMatchObject({
      flexGrow: 0,
      flexShrink: 1,
    })
  })

  it('throws when a slot is used outside a Dialog', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderWithTheme(<Dialog.Title>orphan</Dialog.Title>)).toThrow(
      /must be rendered inside a <Dialog>/,
    )
    errorSpy.mockRestore()
  })
})

describe('Dialog — fullscreen', () => {
  it('renders a close button, header title, and header actions', async () => {
    const onDismiss = jest.fn()
    renderDialog(
      <Dialog
        visible
        variant="fullscreen"
        onDismiss={onDismiss}
        testID="dialog"
      >
        <Dialog.Title>Edit profile</Dialog.Title>
        <Dialog.Content>Body content</Dialog.Content>
        <Dialog.Actions>
          <Button variant="text" onPress={jest.fn()}>
            Save
          </Button>
        </Dialog.Actions>
      </Dialog>,
    )

    expect(await screen.findByText('Edit profile')).toBeTruthy()
    expect(screen.getByText('Body content')).toBeTruthy()
    expect(screen.getByText('Save')).toBeTruthy()

    fireEvent.press(screen.getByLabelText('Close'))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('pads the surface by the safe-area insets', async () => {
    const insets = { top: 47, right: 0, bottom: 34, left: 0 }
    renderWithTheme(
      <SafeAreaProvider
        initialMetrics={{
          insets,
          frame: { x: 0, y: 0, width: 402, height: 874 },
        }}
      >
        <PortalHost>
          <Dialog
            visible
            variant="fullscreen"
            onDismiss={jest.fn()}
            testID="dialog"
          >
            <Dialog.Title>Title</Dialog.Title>
          </Dialog>
        </PortalHost>
      </SafeAreaProvider>,
    )
    const surface = await screen.findByTestId('dialog')
    expect(getStyle(surface)).toMatchObject({
      paddingTop: 47,
      paddingBottom: 34,
    })
  })

  it('renders no scrim', async () => {
    renderDialog(
      <Dialog visible variant="fullscreen" onDismiss={jest.fn()}>
        <Dialog.Title>Edit profile</Dialog.Title>
      </Dialog>,
    )
    await screen.findByText('Edit profile')
    expect(screen.queryByLabelText('Close dialog')).toBeNull()
  })

  it('uses the surface color and role=dialog', async () => {
    renderDialog(
      <Dialog
        visible
        variant="fullscreen"
        onDismiss={jest.fn()}
        testID="dialog"
      >
        <Dialog.Title>Edit profile</Dialog.Title>
      </Dialog>,
    )
    const surface = await screen.findByTestId('dialog')
    const style = StyleSheet.flatten(surface.props.style)
    expect(style.backgroundColor).toBe(lightTheme.colors.surface)
    expect(surface.props.role).toBe('dialog')
  })

  it('honours a custom close label', async () => {
    renderDialog(
      <Dialog
        visible
        variant="fullscreen"
        onDismiss={jest.fn()}
        closeAccessibilityLabel="Discard"
      >
        <Dialog.Title>Edit profile</Dialog.Title>
      </Dialog>,
    )
    expect(await screen.findByLabelText('Discard')).toBeTruthy()
  })
})

// What a device settles on after the entrance, which the rest of this file
// cannot see: `renderWithTheme` is a single pass, so it reads the `initial`
// values (basic: opacity 0 / scale 0.8, fullscreen: opacity 0 / translateY 48)
// and stays there. The animation runs on the Motion layer *above* the surface
// that `testID` names, hence the derived `-layer` and `-scrim` handles.
describe('Dialog — settled entrance', () => {
  function renderSettledDialog(ui: React.ReactElement) {
    return renderSettled(<PortalHost>{ui}</PortalHost>)
  }

  it('settles the basic entrance on its animate target', async () => {
    renderSettledDialog(
      <Dialog visible onDismiss={jest.fn()} testID="dialog">
        <Dialog.Title>Delete file?</Dialog.Title>
      </Dialog>,
    )

    const layer = getStyle(await screen.findByTestId('dialog-layer'))
    expect(layer.opacity).toBe(1)
    expect(layer.transform).toEqual([{ scale: 1 }])
    expect(getStyle(screen.getByTestId('dialog-scrim')).opacity).toBe(1)
  })

  it('settles the fullscreen entrance on its animate target', async () => {
    renderSettledDialog(
      <Dialog
        visible
        variant="fullscreen"
        onDismiss={jest.fn()}
        testID="dialog"
      >
        <Dialog.Title>Edit profile</Dialog.Title>
      </Dialog>,
    )

    const layer = getStyle(await screen.findByTestId('dialog-layer'))
    expect(layer.opacity).toBe(1)
    expect(layer.transform).toEqual([{ translateY: 0 }])
    expect(screen.queryByTestId('dialog-scrim')).toBeNull()
  })

  it('names the animated layers off the testID, or not at all', async () => {
    renderSettledDialog(
      <Dialog visible onDismiss={jest.fn()}>
        <Dialog.Title>Delete file?</Dialog.Title>
      </Dialog>,
    )

    await screen.findByText('Delete file?')
    expect(screen.queryByTestId('undefined-layer')).toBeNull()
    expect(screen.queryByTestId('undefined-scrim')).toBeNull()
  })
})

// A component that animates on its own renders a `Motion.*` with no `exit`.
// Before `@rootnative/inertia` 0.0.17, that removed the closing dialog on the
// first frame of its exit, so the dialog's own exit did not play.
describe('Dialog — exit with self-animating content', () => {
  it.each([
    ['LinearProgress', <LinearProgress key="linear" />],
    ['CircularProgress', <CircularProgress key="circular" />],
    ['Skeleton', <Skeleton key="skeleton" width={40} height={10} />],
  ])('keeps its layer for the exit when it holds a %s', (_, content) => {
    const ui = (visible: boolean) => (
      <PortalHost>
        <Dialog visible={visible} onDismiss={jest.fn()} testID="dialog">
          {content}
        </Dialog>
      </PortalHost>
    )
    const { rerender } = renderWithTheme(ui(true))
    rerender(ui(false))
    expect(screen.queryByTestId('dialog-layer')).not.toBeNull()
  })
})
