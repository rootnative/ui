import { lightTheme } from '@rootnative/core'
import type { SharedValue } from '@rootnative/inertia'
import { renderSettled, renderWithTheme } from '@rootnative/utils/test'
import { act, fireEvent, screen } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { AccessibilityInfo, I18nManager, StyleSheet, Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import type { ReactTestInstance } from 'react-test-renderer'
import { useAppBarContentColor } from '../appbar'
import { IconButton } from '../icon-button'
import { Toolbar } from '../toolbar'
import type { ToolbarProps } from '../toolbar'
import {
  DOCKED_TOOLBAR_FIXED_GAP,
  DOCKED_TOOLBAR_HEIGHT,
  DOCKED_TOOLBAR_MIN_GAP,
  DOCKED_TOOLBAR_PADDING,
  FLOATING_TOOLBAR_GAP,
  FLOATING_TOOLBAR_PADDING,
  FLOATING_TOOLBAR_SCREEN_OFFSET,
  FLOATING_TOOLBAR_SIZE,
  FLOATING_TOOLBAR_VERTICAL_SCREEN_OFFSET,
  TOOLBAR_FAB_COLLAPSED_SIZE,
  SLOT_TRACK_SIZE,
  TOOLBAR_FAB_GAP,
} from '../toolbar/styles'

function rootStyle() {
  return StyleSheet.flatten(screen.getByTestId('toolbar').props.style)
}

// A docked toolbar is root > SafeAreaView > row.
function dockedSafeArea() {
  return screen.getByTestId('toolbar').props.children
}

function dockedRowStyle() {
  return StyleSheet.flatten(dockedSafeArea().props.children.props.style)
}

/** The nearest host node above `node`, past the composite wrappers. */
function hostParent(node: ReactTestInstance) {
  let parent = node.parent
  while (parent && typeof parent.type !== 'string') {
    parent = parent.parent
  }
  return parent
}

function buttonStyle(label: string) {
  return StyleSheet.flatten(screen.getByLabelText(label).props.style)
}

function iconColor(name: string) {
  return screen.getByText(name, { includeHiddenElements: true }).props.color
}

function ContentColorProbe() {
  return <Text testID="probe">{useAppBarContentColor()}</Text>
}

describe('Toolbar', () => {
  it('renders its children', () => {
    renderWithTheme(
      <Toolbar>
        <IconButton
          variant="standard"
          icon="format-bold"
          accessibilityLabel="Bold"
        />
        <IconButton
          variant="standard"
          icon="format-italic"
          accessibilityLabel="Italic"
        />
      </Toolbar>,
    )
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('is a toolbar for a screen reader', () => {
    renderWithTheme(<Toolbar testID="toolbar" />)
    expect(screen.getByTestId('toolbar').props.role).toBe('toolbar')
  })

  it('lets a consumer role replace the toolbar', () => {
    renderWithTheme(<Toolbar role="menubar" testID="toolbar" />)
    expect(screen.getByTestId('toolbar').props.role).toBe('menubar')
  })

  it('passes the other View props to the root', () => {
    renderWithTheme(<Toolbar testID="toolbar" accessibilityLabel="Format" />)
    expect(screen.getByTestId('toolbar').props.accessibilityLabel).toBe(
      'Format',
    )
  })

  it('is a 64dp pill with 8dp padding and 4dp between the items', () => {
    renderWithTheme(<Toolbar testID="toolbar" />)
    expect(rootStyle()).toMatchObject({
      flexDirection: 'row',
      minHeight: FLOATING_TOOLBAR_SIZE,
      padding: FLOATING_TOOLBAR_PADDING,
      gap: FLOATING_TOOLBAR_GAP,
      borderRadius: lightTheme.shape.cornerFull,
    })
    expect(FLOATING_TOOLBAR_SIZE).toBe(64)
    expect(FLOATING_TOOLBAR_PADDING).toBe(8)
    expect(FLOATING_TOOLBAR_GAP).toBe(4)
  })

  it('sizes to its content, and lets style place it', () => {
    renderWithTheme(<Toolbar testID="toolbar" />)
    expect(rootStyle().alignSelf).toBe('flex-start')

    renderWithTheme(
      <Toolbar testID="toolbar" style={{ alignSelf: 'center', bottom: 16 }} />,
    )
    expect(rootStyle()).toMatchObject({ alignSelf: 'center', bottom: 16 })
  })

  it('does not clip, so the shadow stays on iOS', () => {
    renderWithTheme(<Toolbar testID="toolbar" />)
    expect(rootStyle().overflow).not.toBe('hidden')
  })

  describe.each([
    {
      colorStyle: 'standard' as const,
      container: lightTheme.colors.surfaceContainer,
      content: lightTheme.colors.onSurfaceVariant,
      selectedContainer: lightTheme.colors.secondaryContainer,
      selectedContent: lightTheme.colors.onSecondaryContainer,
    },
    {
      colorStyle: 'vibrant' as const,
      container: lightTheme.colors.primaryContainer,
      content: lightTheme.colors.onPrimaryContainer,
      selectedContainer: lightTheme.colors.surfaceContainer,
      selectedContent: lightTheme.colors.onSurface,
    },
  ])(
    'colorStyle $colorStyle',
    ({
      colorStyle,
      container,
      content,
      selectedContainer,
      selectedContent,
    }) => {
      function renderToolbar() {
        renderWithTheme(
          <Toolbar colorStyle={colorStyle} testID="toolbar">
            <IconButton
              variant="standard"
              icon="format-bold"
              accessibilityLabel="Bold"
            />
            <IconButton
              variant="standard"
              icon="format-italic"
              accessibilityLabel="Italic"
              selected
            />
            <ContentColorProbe />
          </Toolbar>,
        )
      }

      it('draws the container of the color style', () => {
        renderToolbar()
        expect(rootStyle().backgroundColor).toBe(container)
      })

      it('colors a standard icon button with the content color', () => {
        renderToolbar()
        expect(iconColor('format-bold')).toBe(content)
        expect(buttonStyle('Bold').backgroundColor).toBe('transparent')
      })

      it('fills a selected standard toggle with the selected colors', () => {
        renderToolbar()
        expect(iconColor('format-italic')).toBe(selectedContent)
        expect(buttonStyle('Italic').backgroundColor).toBe(selectedContainer)
      })

      it('gives other content the content color', () => {
        renderToolbar()
        expect(screen.getByTestId('probe').props.children).toBe(content)
      })
    },
  )

  it('moves the fill to a toggle when it becomes selected', () => {
    const { flush } = renderSettled(
      <Toolbar>
        <IconButton
          variant="standard"
          icon="format-bold"
          accessibilityLabel="Bold"
          defaultSelected={false}
        />
      </Toolbar>,
    )
    expect(buttonStyle('Bold').backgroundColor).toBe('transparent')
    fireEvent.press(screen.getByLabelText('Bold'))
    flush()
    expect(buttonStyle('Bold').backgroundColor).toBe(
      lightTheme.colors.secondaryContainer,
    )
    expect(iconColor('format-bold')).toBe(
      lightTheme.colors.onSecondaryContainer,
    )
  })

  it('leaves a filled icon button in its own colors', () => {
    renderWithTheme(
      <Toolbar colorStyle="vibrant">
        <IconButton icon="plus" accessibilityLabel="Add" />
      </Toolbar>,
    )
    expect(buttonStyle('Add').backgroundColor).toBe(lightTheme.colors.primary)
    expect(iconColor('plus')).toBe(lightTheme.colors.onPrimary)
  })

  it('keeps primary on a selected standard toggle outside a toolbar', () => {
    renderWithTheme(
      <IconButton
        variant="standard"
        icon="format-bold"
        accessibilityLabel="Bold"
        selected
      />,
    )
    expect(iconColor('format-bold')).toBe(lightTheme.colors.primary)
    expect(buttonStyle('Bold').backgroundColor).toBe('transparent')
  })

  describe('overrides', () => {
    it('applies containerColor to the background', () => {
      renderWithTheme(<Toolbar containerColor="#FF0000" testID="toolbar" />)
      expect(rootStyle().backgroundColor).toBe('#FF0000')
    })

    it('applies contentColor to the icons that are not selected', () => {
      renderWithTheme(
        <Toolbar contentColor="#00FF00">
          <IconButton
            variant="standard"
            icon="format-bold"
            accessibilityLabel="Bold"
          />
          <IconButton
            variant="standard"
            icon="format-italic"
            accessibilityLabel="Italic"
            selected
          />
        </Toolbar>,
      )
      expect(iconColor('format-bold')).toBe('#00FF00')
      expect(iconColor('format-italic')).toBe(
        lightTheme.colors.onSecondaryContainer,
      )
    })

    it("lets a button's containerColor replace the selected fill", () => {
      renderWithTheme(
        <Toolbar>
          <IconButton
            variant="standard"
            icon="format-bold"
            accessibilityLabel="Bold"
            containerColor="#0000FF"
            selected
          />
        </Toolbar>,
      )
      expect(buttonStyle('Bold').backgroundColor).toBe('#0000FF')
    })

    it('applies the style prop after the defaults', () => {
      renderWithTheme(<Toolbar style={{ opacity: 0.5 }} testID="toolbar" />)
      expect(rootStyle().opacity).toBe(0.5)
    })
  })

  describe('vertical', () => {
    it('is a 64dp wide pill with the items in a column', () => {
      renderWithTheme(
        <Toolbar orientation="vertical" testID="toolbar">
          <IconButton
            variant="standard"
            icon="pencil-outline"
            accessibilityLabel="Draw"
          />
        </Toolbar>,
      )
      const root = rootStyle()
      expect(root).toMatchObject({
        flexDirection: 'column',
        alignItems: 'center',
        minWidth: FLOATING_TOOLBAR_SIZE,
        padding: FLOATING_TOOLBAR_PADDING,
        gap: FLOATING_TOOLBAR_GAP,
        borderRadius: lightTheme.shape.cornerFull,
      })
      expect(root.minHeight).toBeUndefined()
    })

    it('keeps the toolbar role, the colors and the shadow', () => {
      renderWithTheme(
        <Toolbar orientation="vertical" colorStyle="vibrant" testID="toolbar">
          <IconButton
            variant="standard"
            icon="pencil-outline"
            accessibilityLabel="Draw"
            selected
          />
        </Toolbar>,
      )
      expect(screen.getByTestId('toolbar').props.role).toBe('toolbar')
      expect(rootStyle()).toMatchObject({
        backgroundColor: lightTheme.colors.primaryContainer,
        shadowOpacity: lightTheme.elevation.level3.shadowOpacity,
      })
      expect(buttonStyle('Draw').backgroundColor).toBe(
        lightTheme.colors.surfaceContainer,
      )
    })

    it('sets no aria-orientation off the web', () => {
      renderWithTheme(<Toolbar orientation="vertical" testID="toolbar" />)
      expect(
        screen.getByTestId('toolbar').props['aria-orientation'],
      ).toBeUndefined()
    })

    // A docked toolbar is always horizontal. The directive below is the
    // assertion: it fails the build if the union ever accepts the pair.
    it('rejects orientation on a docked toolbar at the type level', () => {
      renderWithTheme(
        // @ts-expect-error - orientation is for a floating toolbar only
        <Toolbar variant="docked" orientation="vertical" testID="toolbar" />,
      )
      // A consumer on plain JS gets no type error, so the docked row stays a
      // row.
      expect(dockedRowStyle().flexDirection).toBe('row')
    })
  })

  describe('docked', () => {
    it('is a full-width toolbar with no corner and no shadow', () => {
      renderWithTheme(<Toolbar variant="docked" testID="toolbar" />)
      const root = rootStyle()
      expect(screen.getByTestId('toolbar').props.role).toBe('toolbar')
      expect(root.alignSelf).toBe('stretch')
      expect(root.backgroundColor).toBe(lightTheme.colors.surfaceContainer)
      expect(root.borderRadius).toBeUndefined()
      expect(root.shadowOpacity).toBeUndefined()
      expect(root.elevation).toBeUndefined()
    })

    it('lays out a 64dp row with 16dp padding, spaced between', () => {
      renderWithTheme(<Toolbar variant="docked" testID="toolbar" />)
      expect(dockedRowStyle()).toMatchObject({
        flexDirection: 'row',
        height: DOCKED_TOOLBAR_HEIGHT,
        paddingHorizontal: DOCKED_TOOLBAR_PADDING,
        justifyContent: 'space-between',
        gap: DOCKED_TOOLBAR_MIN_GAP,
      })
      expect(DOCKED_TOOLBAR_HEIGHT).toBe(64)
      expect(DOCKED_TOOLBAR_PADDING).toBe(16)
      expect(DOCKED_TOOLBAR_MIN_GAP).toBe(4)
    })

    it('centres the items 32dp apart with arrangement fixed', () => {
      renderWithTheme(
        <Toolbar variant="docked" arrangement="fixed" testID="toolbar" />,
      )
      expect(dockedRowStyle()).toMatchObject({
        justifyContent: 'center',
        gap: DOCKED_TOOLBAR_FIXED_GAP,
      })
      expect(DOCKED_TOOLBAR_FIXED_GAP).toBe(32)
    })

    it('draws the vibrant container, and fills a selected toggle', () => {
      renderWithTheme(
        <Toolbar variant="docked" colorStyle="vibrant" testID="toolbar">
          <IconButton
            variant="standard"
            icon="format-bold"
            accessibilityLabel="Bold"
          />
          <IconButton
            variant="standard"
            icon="format-italic"
            accessibilityLabel="Italic"
            selected
          />
        </Toolbar>,
      )
      expect(rootStyle().backgroundColor).toBe(
        lightTheme.colors.primaryContainer,
      )
      expect(iconColor('format-bold')).toBe(
        lightTheme.colors.onPrimaryContainer,
      )
      expect(buttonStyle('Italic').backgroundColor).toBe(
        lightTheme.colors.surfaceContainer,
      )
      expect(iconColor('format-italic')).toBe(lightTheme.colors.onSurface)
    })

    it('pads the sides by default', () => {
      renderWithTheme(<Toolbar variant="docked" testID="toolbar" />)
      expect(dockedSafeArea().props.edges).toEqual(['left', 'right'])
    })

    it('pads the bottom too with insetBottom', () => {
      renderWithTheme(<Toolbar variant="docked" insetBottom testID="toolbar" />)
      expect(dockedSafeArea().props.edges).toEqual(['left', 'right', 'bottom'])
    })

    it('pads no side with insetSides={false}', () => {
      renderWithTheme(
        <Toolbar variant="docked" insetSides={false} testID="toolbar" />,
      )
      expect(dockedSafeArea().props.edges).toEqual([])
    })

    it('lets a consumer role replace the toolbar', () => {
      renderWithTheme(
        <Toolbar variant="docked" role="menubar" testID="toolbar" />,
      )
      expect(screen.getByTestId('toolbar').props.role).toBe('menubar')
    })

    it('applies containerColor and style', () => {
      renderWithTheme(
        <Toolbar
          variant="docked"
          containerColor="#FF0000"
          style={{ opacity: 0.5 }}
          testID="toolbar"
        />,
      )
      expect(rootStyle()).toMatchObject({
        backgroundColor: '#FF0000',
        opacity: 0.5,
      })
    })

    // The docked-only props are a type error on a floating toolbar. The
    // directive below is the assertion: it fails the build if the union ever
    // stops rejecting them.
    it('rejects a docked-only prop on a floating toolbar at the type level', () => {
      renderWithTheme(
        // @ts-expect-error - insetBottom needs variant="docked"
        <Toolbar insetBottom testID="toolbar" />,
      )
      // A consumer on plain JS gets no type error, so the toolbar stays a
      // floating pill and ignores the prop.
      expect(rootStyle()).toMatchObject({
        borderRadius: lightTheme.shape.cornerFull,
        minHeight: FLOATING_TOOLBAR_SIZE,
      })
    })
  })

  describe('scrollOffset', () => {
    // The Jest mock runs the reaction once per render, so a plain `{ value }`
    // stub that a test changes between renders is a scroll offset. The mock
    // `interpolate` is a step function: only the end points are observable.
    function offsetAt(value: number): SharedValue<number> {
      return { value } as SharedValue<number>
    }

    function translate(key: 'translateX' | 'translateY') {
      const transform = rootStyle().transform as
        | Array<Record<string, number>>
        | undefined
      return transform?.find((entry) => key in entry)?.[key]
    }

    function renderHiding(
      props: Partial<ToolbarProps> = {},
      wrap: (ui: ReactElement) => ReactElement = (ui) => ui,
    ) {
      const offset = offsetAt(0)
      const result = renderSettled(
        wrap(
          <Toolbar
            {...(props as ToolbarProps)}
            scrollOffset={offset}
            testID="toolbar"
          />,
        ),
      )
      const scrollTo = (value: number) => {
        offset.value = value
        result.flush()
      }
      return { ...result, scrollTo }
    }

    // The size of a horizontal floating toolbar of five icon buttons.
    const FLOATING_LAYOUT = { x: 0, y: 0, width: 232, height: 64 }

    afterEach(() => {
      jest.restoreAllMocks()
    })

    it('adds no transform without scrollOffset', () => {
      renderWithTheme(<Toolbar testID="toolbar" />)
      expect(rootStyle().transform).toBeUndefined()
      renderWithTheme(<Toolbar variant="docked" testID="toolbar" />)
      expect(rootStyle().transform).toBeUndefined()
    })

    it('stays in place at the top of the content', () => {
      renderHiding()
      expect(translate('translateY')).toBe(0)
    })

    it('moves a floating toolbar down by its size and the 16dp offset', () => {
      const { scrollTo } = renderHiding()
      scrollTo(300)
      expect(translate('translateY')).toBe(
        FLOATING_TOOLBAR_SIZE + FLOATING_TOOLBAR_SCREEN_OFFSET,
      )
      expect(FLOATING_TOOLBAR_SCREEN_OFFSET).toBe(16)
    })

    it('comes back while the content scrolls up', () => {
      const { scrollTo } = renderHiding()
      scrollTo(300)
      scrollTo(200)
      expect(translate('translateY')).toBe(0)
    })

    it('adds the safe-area inset of the edge', () => {
      const { scrollTo } = renderHiding({}, (ui) => (
        <SafeAreaProvider
          initialMetrics={{
            insets: { top: 47, right: 0, bottom: 34, left: 0 },
            frame: { x: 0, y: 0, width: 402, height: 874 },
          }}
        >
          {ui}
        </SafeAreaProvider>
      ))
      scrollTo(300)
      expect(translate('translateY')).toBe(
        FLOATING_TOOLBAR_SIZE + FLOATING_TOOLBAR_SCREEN_OFFSET + 34,
      )
    })

    it('moves up with hideEdge top', () => {
      const { scrollTo } = renderHiding({ hideEdge: 'top' })
      scrollTo(300)
      expect(translate('translateY')).toBe(
        -(FLOATING_TOOLBAR_SIZE + FLOATING_TOOLBAR_SCREEN_OFFSET),
      )
    })

    it('moves to the start by its measured width with hideEdge start', () => {
      const { scrollTo } = renderHiding({ hideEdge: 'start' })
      fireEvent(screen.getByTestId('toolbar'), 'layout', {
        nativeEvent: { layout: FLOATING_LAYOUT },
      })
      scrollTo(600)
      expect(translate('translateX')).toBe(
        -(FLOATING_LAYOUT.width + FLOATING_TOOLBAR_SCREEN_OFFSET),
      )
    })

    it('moves a vertical toolbar to the end by its width and the 24dp offset', () => {
      const { scrollTo } = renderHiding({ orientation: 'vertical' })
      scrollTo(300)
      expect(translate('translateX')).toBe(
        FLOATING_TOOLBAR_SIZE + FLOATING_TOOLBAR_VERTICAL_SCREEN_OFFSET,
      )
      expect(FLOATING_TOOLBAR_VERTICAL_SCREEN_OFFSET).toBe(24)
    })

    describe('in RTL', () => {
      const wasRTL = I18nManager.isRTL
      beforeEach(() => {
        Object.defineProperty(I18nManager, 'isRTL', {
          value: true,
          configurable: true,
        })
      })
      afterEach(() => {
        Object.defineProperty(I18nManager, 'isRTL', {
          value: wasRTL,
          configurable: true,
        })
      })

      // A transform doesn't mirror, so the end edge is the left side.
      it('moves a vertical toolbar left to the end edge', () => {
        const { scrollTo } = renderHiding({ orientation: 'vertical' })
        scrollTo(300)
        expect(translate('translateX')).toBe(
          -(FLOATING_TOOLBAR_SIZE + FLOATING_TOOLBAR_VERTICAL_SCREEN_OFFSET),
        )
      })
    })

    it('moves a docked toolbar down by its measured height', () => {
      const { scrollTo } = renderHiding({
        variant: 'docked',
        insetBottom: true,
      })
      fireEvent(screen.getByTestId('toolbar'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 402, height: 98 } },
      })
      scrollTo(300)
      expect(translate('translateY')).toBe(98)
    })

    it('comes back when a control in the toolbar takes focus', () => {
      const { flush, scrollTo } = renderHiding()
      scrollTo(300)
      fireEvent(screen.getByTestId('toolbar'), 'focus')
      flush()
      expect(translate('translateY')).toBe(0)
    })

    it('stays in place while a screen reader is on', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
        .mockResolvedValue(true)
      const { scrollTo } = renderHiding()
      await act(async () => {})
      scrollTo(300)
      expect(translate('translateY')).toBe(0)
    })

    // A docked toolbar always moves down. The directive below is the
    // assertion: it fails the build if the union ever accepts the pair.
    it('rejects hideEdge on a docked toolbar at the type level', () => {
      renderWithTheme(
        // @ts-expect-error - hideEdge is for a floating toolbar only
        <Toolbar variant="docked" hideEdge="top" testID="toolbar" />,
      )
      expect(dockedRowStyle().flexDirection).toBe('row')
    })
  })

  describe('expand and collapse', () => {
    const leading = (
      <IconButton variant="standard" icon="undo" accessibilityLabel="Undo" />
    )
    const trailing = (
      <IconButton variant="standard" icon="redo" accessibilityLabel="Redo" />
    )
    const middle = (
      <IconButton variant="standard" icon="pencil" accessibilityLabel="Edit" />
    )

    function slot(side: 'leading' | 'trailing') {
      return StyleSheet.flatten(
        screen.getByTestId(`toolbar-${side}`).props.style,
      )
    }

    function slotContent(side: 'leading' | 'trailing') {
      return StyleSheet.flatten(
        screen.getByTestId(`toolbar-${side}-content`, {
          includeHiddenElements: true,
        }).props.style,
      )
    }

    function layOut(side: 'leading' | 'trailing', width: number) {
      fireEvent(
        screen.getByTestId(`toolbar-${side}-content`, {
          includeHiddenElements: true,
        }),
        'layout',
        { nativeEvent: { layout: { x: 0, y: 0, width, height: 48 } } },
      )
    }

    afterEach(() => {
      jest.restoreAllMocks()
    })

    it('shows leading and trailing by default, at their measured size', () => {
      const { flush } = renderSettled(
        <Toolbar leading={leading} trailing={trailing} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      layOut('leading', 48)
      layOut('trailing', 92)
      flush()
      expect(slot('leading')).toMatchObject({ width: 48, overflow: 'hidden' })
      expect(slot('trailing').width).toBe(92)
      expect(slotContent('leading').display).toBe('flex')
      expect(screen.getAllByRole('button')).toHaveLength(3)
    })

    it('moves the gap into the slots, so a closed slot leaves none', () => {
      renderWithTheme(
        <Toolbar leading={leading} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      expect(rootStyle().gap).toBe(0)
      expect(slotContent('leading').gap).toBe(FLOATING_TOOLBAR_GAP)
    })

    // On native, Yoga limits an absolute view with one inset to the width of
    // its parent. Content placed straight in the closing clip measured
    // narrower as the clip closed, and the slot kept that size. The content
    // sits in a long track instead, and the track carries the anchor.
    it('measures the slot content in a long track, out of reach of the clip', () => {
      renderWithTheme(
        <Toolbar leading={leading} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      const content = screen.getByTestId('toolbar-leading-content')
      expect(StyleSheet.flatten(content.props.style).position).toBeUndefined()
      expect(
        StyleSheet.flatten(hostParent(content)?.props.style),
      ).toMatchObject({ position: 'absolute', width: SLOT_TRACK_SIZE })
    })

    it('closes the slots and takes them off the tree with expanded={false}', () => {
      renderSettled(
        <Toolbar
          expanded={false}
          leading={leading}
          trailing={trailing}
          testID="toolbar"
        >
          {middle}
        </Toolbar>,
      )
      expect(slot('leading').width).toBe(0)
      expect(slotContent('leading').display).toBe('none')
      expect(slotContent('trailing').display).toBe('none')
      expect(screen.getAllByRole('button')).toHaveLength(1)
    })

    it('opens at once and closes after its clip reaches 0', () => {
      const ui = (expanded: boolean) => (
        <Toolbar expanded={expanded} leading={leading} testID="toolbar">
          {middle}
        </Toolbar>
      )
      const { rerender, flush } = renderSettled(ui(false))
      rerender(ui(true))
      expect(slotContent('leading').display).toBe('flex')
      layOut('leading', 48)
      flush()
      expect(slot('leading').width).toBe(48)

      rerender(ui(false))
      flush()
      expect(slot('leading').width).toBe(0)
      expect(slotContent('leading').display).toBe('none')
    })

    it('stays open while a screen reader is on', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
        .mockResolvedValue(true)
      const { flush } = renderSettled(
        <Toolbar expanded={false} leading={leading} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      await act(async () => {})
      flush()
      expect(slotContent('leading').display).toBe('flex')
    })

    it('gives the slots the toolbar colors', () => {
      renderWithTheme(
        <Toolbar colorStyle="vibrant" leading={leading} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      expect(iconColor('undo')).toBe(lightTheme.colors.onPrimaryContainer)
    })

    it('opens a vertical slot by its height', () => {
      const { flush } = renderSettled(
        <Toolbar orientation="vertical" trailing={trailing} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      fireEvent(screen.getByTestId('toolbar-trailing-content'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 0, width: 48, height: 44 } },
      })
      flush()
      expect(slot('trailing').height).toBe(44)
      expect(slot('trailing').width).toBeUndefined()
    })

    // The slots are floating only. The directive below is the assertion: it
    // fails the build if the union ever accepts the pair.
    it('rejects leading on a docked toolbar at the type level', () => {
      renderWithTheme(
        // @ts-expect-error - leading is for a floating toolbar only
        <Toolbar variant="docked" leading={leading} testID="toolbar" />,
      )
      expect(dockedRowStyle().flexDirection).toBe('row')
    })
  })

  describe('fab', () => {
    const FAB = { icon: 'plus', accessibilityLabel: 'Add' }
    const middle = (
      <IconButton variant="standard" icon="pencil" accessibilityLabel="Edit" />
    )

    function style(testID: string) {
      return StyleSheet.flatten(
        screen.getByTestId(testID, { includeHiddenElements: true }).props.style,
      )
    }

    function fabButtonStyle() {
      return StyleSheet.flatten(screen.getByLabelText('Add').props.style)
    }

    function layOutPill(width: number) {
      fireEvent(
        screen.getByTestId('toolbar-pill-content', {
          includeHiddenElements: true,
        }),
        'layout',
        { nativeEvent: { layout: { x: 0, y: 0, width, height: 64 } } },
      )
    }

    afterEach(() => {
      jest.restoreAllMocks()
    })

    it('draws no surface of its own, 80dp tall with an 8dp gap', () => {
      renderWithTheme(
        <Toolbar fab={FAB} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      const root = rootStyle()
      expect(root).toMatchObject({
        flexDirection: 'row',
        minHeight: TOOLBAR_FAB_COLLAPSED_SIZE,
        gap: TOOLBAR_FAB_GAP,
      })
      expect(root.backgroundColor).toBeUndefined()
      expect(root.borderRadius).toBeUndefined()
      expect(screen.getByTestId('toolbar').props.role).toBe('toolbar')
      expect(TOOLBAR_FAB_COLLAPSED_SIZE).toBe(80)
      expect(TOOLBAR_FAB_GAP).toBe(8)
    })

    it('puts the FAB after the toolbar by default, and before it at start', () => {
      renderWithTheme(
        <Toolbar fab={FAB} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      const keys = (children: ReactElement[]) => children.map((c) => c.key)
      expect(keys(screen.getByTestId('toolbar').props.children)).toEqual([
        'pill',
        'fab',
      ])
      renderWithTheme(
        <Toolbar fab={FAB} fabPosition="start" testID="toolbar">
          {middle}
        </Toolbar>,
      )
      expect(keys(screen.getByTestId('toolbar').props.children)).toEqual([
        'fab',
        'pill',
      ])
    })

    it('draws a 56dp FAB with a 16dp corner while expanded', () => {
      const { flush } = renderSettled(
        <Toolbar fab={FAB} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      layOutPill(64)
      flush()
      expect(style('toolbar-fab')).toMatchObject({ width: 56, height: 56 })
      expect(fabButtonStyle().borderRadius).toBe(lightTheme.shape.cornerLarge)
      expect(style('toolbar-pill').width).toBe(64)
      expect(style('toolbar-pill-content').display).toBe('flex')
      expect(screen.getAllByRole('button')).toHaveLength(2)
    })

    it('closes the toolbar and grows the FAB to 80dp while collapsed', () => {
      renderSettled(
        <Toolbar fab={FAB} expanded={false} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      layOutPill(64)
      expect(style('toolbar-fab')).toMatchObject({ width: 80, height: 80 })
      expect(fabButtonStyle().borderRadius).toBe(
        lightTheme.shape.cornerLarge * 1.25,
      )
      expect(style('toolbar-pill').width).toBe(0)
      expect(style('toolbar-pill-content').display).toBe('none')
      expect(screen.getAllByRole('button')).toHaveLength(1)
    })

    it('opens and closes the toolbar when expanded changes', () => {
      const ui = (expanded: boolean) => (
        <Toolbar fab={FAB} expanded={expanded} testID="toolbar">
          {middle}
        </Toolbar>
      )
      const { rerender, flush } = renderSettled(ui(true))
      layOutPill(64)
      flush()
      rerender(ui(false))
      flush()
      expect(style('toolbar-fab').width).toBe(80)
      expect(style('toolbar-pill-content').display).toBe('none')
      rerender(ui(true))
      flush()
      expect(style('toolbar-fab').width).toBe(56)
      expect(style('toolbar-pill').width).toBe(64)
      expect(style('toolbar-pill-content').display).toBe('flex')
    })

    it('stays expanded while a screen reader is on', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isScreenReaderEnabled')
        .mockResolvedValue(true)
      const { flush } = renderSettled(
        <Toolbar fab={FAB} expanded={false} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      layOutPill(64)
      await act(async () => {})
      flush()
      expect(style('toolbar-fab').width).toBe(56)
      expect(style('toolbar-pill-content').display).toBe('flex')
    })

    it.each([
      {
        colorStyle: 'standard' as const,
        container: lightTheme.colors.secondaryContainer,
        content: lightTheme.colors.onSecondaryContainer,
      },
      {
        colorStyle: 'vibrant' as const,
        container: lightTheme.colors.tertiaryContainer,
        content: lightTheme.colors.onTertiaryContainer,
      },
    ])(
      'colors the FAB from the $colorStyle tokens',
      ({ colorStyle, container, content }) => {
        renderWithTheme(
          <Toolbar fab={FAB} colorStyle={colorStyle} testID="toolbar">
            {middle}
          </Toolbar>,
        )
        expect(fabButtonStyle().backgroundColor).toBe(container)
        expect(iconColor('plus')).toBe(content)
      },
    )

    it('calls onPress, and not while disabled', () => {
      const onPress = jest.fn()
      const { rerender } = renderWithTheme(
        <Toolbar fab={{ ...FAB, onPress }} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      fireEvent.press(screen.getByLabelText('Add'))
      expect(onPress).toHaveBeenCalledTimes(1)
      rerender(
        <Toolbar fab={{ ...FAB, onPress, disabled: true }} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      fireEvent.press(screen.getByLabelText('Add'))
      expect(onPress).toHaveBeenCalledTimes(1)
      expect(
        screen.getByLabelText('Add').props.accessibilityState?.disabled,
      ).toBe(true)
    })

    it('anchors the FAB at the outer edge of its slot, so it grows inward', () => {
      renderWithTheme(
        <Toolbar fab={FAB} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      // The nearest host ancestor of the FAB frame is its slot. The frame's
      // own Animated wrapper is not a host node, so the walk skips it.
      let node = screen.getByTestId('toolbar-fab').parent
      while (node && typeof node.type !== 'string') {
        node = node.parent
      }
      expect(StyleSheet.flatten(node?.props.style)).toMatchObject({
        width: 56,
        height: 80,
        alignItems: 'flex-end',
      })
    })

    // The same Yoga limit as the slots: the toolbar content beside a FAB sits
    // in a long track, so the pill keeps its size while it closes.
    it('measures the toolbar content in a long track, out of reach of the clip', () => {
      renderWithTheme(
        <Toolbar fab={FAB} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      const content = screen.getByTestId('toolbar-pill-content')
      expect(StyleSheet.flatten(content.props.style).position).toBeUndefined()
      expect(
        StyleSheet.flatten(hostParent(content)?.props.style),
      ).toMatchObject({ position: 'absolute', width: SLOT_TRACK_SIZE })
    })

    it('stacks a vertical toolbar and its FAB in a column', () => {
      renderWithTheme(
        <Toolbar fab={FAB} orientation="vertical" testID="toolbar">
          {middle}
        </Toolbar>,
      )
      expect(rootStyle()).toMatchObject({
        flexDirection: 'column',
        minWidth: TOOLBAR_FAB_COLLAPSED_SIZE,
      })
    })

    it('paints one unclipped shadow for the toolbar and one for the FAB', () => {
      renderWithTheme(
        <Toolbar fab={FAB} testID="toolbar">
          {middle}
        </Toolbar>,
      )
      const shadowed: Record<string, unknown>[] = []
      const walk = (node: unknown) => {
        if (!node || typeof node !== 'object') return
        const { props, children } = node as {
          props?: { style?: unknown }
          children?: unknown[]
        }
        const flat = props?.style
          ? (StyleSheet.flatten(props.style) as Record<string, unknown>)
          : null
        if (flat && ((flat.shadowOpacity as number) ?? 0) > 0) {
          shadowed.push(flat)
        }
        ;(children ?? []).forEach(walk)
      }
      walk(screen.toJSON())
      expect(shadowed).toHaveLength(2)
      for (const flat of shadowed) {
        expect(flat.overflow).not.toBe('hidden')
        expect(flat.boxShadow).toBeUndefined()
        expect(flat.shadowOpacity).toBe(
          lightTheme.elevation.level1.shadowOpacity,
        )
      }
    })

    it('gives a JS caller with fab and leading the FAB form', () => {
      renderWithTheme(
        // @ts-expect-error - fab and leading are mutually exclusive
        <Toolbar
          fab={FAB}
          leading={<Text testID="slot">Leading</Text>}
          testID="toolbar"
        >
          {middle}
        </Toolbar>,
      )
      expect(screen.queryByTestId('slot')).toBeNull()
      expect(screen.getByLabelText('Add')).toBeTruthy()
    })

    it('rejects a FAB on a docked toolbar at the type level', () => {
      renderWithTheme(
        // @ts-expect-error - a docked toolbar has no FAB
        <Toolbar variant="docked" fab={FAB} testID="toolbar" />,
      )
      expect(screen.queryByLabelText('Add')).toBeNull()
    })
  })
})
