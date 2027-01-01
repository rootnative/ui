import {
  PORTAL_LAYERS,
  Portal as CorePortal,
  PortalContext as CorePortalContext,
  PortalHost as CorePortalHost,
} from '@rootnative/core'
import { PortalContext as SubpathPortalContext } from '@rootnative/core/portal'
import { renderWithTheme } from '@rootnative/utils/test'
import { screen, within } from '@testing-library/react-native'
import { Text, View } from 'react-native'
import { Dialog } from '../dialog'
import { PortalHost } from '../portal'
import { PortalContext } from '../portal/context'

const noop = () => {}

/** What a component of another package does: it reads the portal from core. */
function OtherMenu() {
  return (
    <CorePortal priority={PORTAL_LAYERS.menu}>
      <Text testID="layer-menu">menu</Text>
    </CorePortal>
  )
}

function OurDialog() {
  return (
    <Dialog visible onDismiss={noop}>
      <Dialog.Content>
        <Text testID="layer-dialog">dialog</Text>
      </Dialog.Content>
    </Dialog>
  )
}

describe('the overlay layer that component packages share', () => {
  it('has one context, from each entry', () => {
    expect(SubpathPortalContext === CorePortalContext).toBe(true)
    expect(PortalContext === CorePortalContext).toBe(true)
  })

  it.each([
    ['the host of this package', PortalHost],
    ['the host of core', CorePortalHost],
  ])('stacks both packages by priority in %s', async (_, Host) => {
    renderWithTheme(
      <Host>
        <View testID="app">
          <OtherMenu />
          <OurDialog />
        </View>
      </Host>,
    )

    await screen.findByTestId('layer-menu')
    // The menu mounts first, so only its priority puts it above the dialog.
    expect(
      screen.getAllByTestId(/^layer-/).map((node) => node.props.testID),
    ).toEqual(['layer-dialog', 'layer-menu'])
    expect(
      within(screen.getByTestId('app')).queryByTestId(/^layer-/),
    ).toBeNull()
  })
})
