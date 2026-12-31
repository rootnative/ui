import { useWindowDimensions } from '@rootnative/core'
import { defaultTopAppBarTokens } from '@rootnative/core/material'
import {
  cubicBezier,
  useAnimation,
  useColorTransition,
  useInterpolatedStyle,
  useMotionValue,
  useTransform,
} from '@rootnative/inertia'
import {
  Animated,
  interpolate,
  useAnimatedStyle,
} from '@rootnative/inertia/reanimated'
import { resolveLogicalKey, selectRTL } from '@rootnative/utils'
import { useCallback, useContext, useMemo, useState } from 'react'
import type { ComponentProps, ReactElement, ReactNode } from 'react'
import type { LayoutChangeEvent, ViewStyle } from 'react-native'
import { Platform, View } from 'react-native'
import { Button } from '../button'
import { IconButton } from '../icon-button'
import type { IconButtonProps } from '../icon-button'
import { AppBarContentColorContext } from '../icon-button/context'
import { resolveAnimatedInsetKey } from '../internal/resolveAnimatedInsetKey'
import { useMaterialTheme } from '../internal/useMaterialTheme'
import {
  barEdges,
  barSideEdges,
  useSideInsetBleed,
} from '../layout/edgesContext'
import { PortalContext } from '../portal/context'
import { SafeAreaView } from '../safe-area'
import type { Edge } from '../safe-area'
import { Tooltip } from '../tooltip'
import { Typography } from '../typography'
import type { TypographyVariant } from '../typography'
import { createStyles, getColorSchemeColors } from './styles'
import type { AppBarNavigationIcon, AppBarProps } from './types'

const AnimatedSafeAreaView = Animated.createAnimatedComponent(SafeAreaView)

// Reanimated 4.5 brands the value `useAnimatedStyle` returns, so it no longer
// widens to `ViewStyle`. Every style here reaches an animated view, so take
// the style prop from one instead of re-declaring a narrower type.
type AnimatedViewStyle = ComponentProps<typeof Animated.View>['style']

type AppBarSize = 'small' | 'medium' | 'large'
function getBackIcon(): IconButtonProps['icon'] {
  if (Platform.OS === 'ios') {
    return selectRTL('chevron-left', 'chevron-right')
  }

  return selectRTL('arrow-left', 'arrow-right')
}

function getNavigationButton(navigationIcon: AppBarNavigationIcon): {
  icon: IconButtonProps['icon']
  accessibilityLabel: string
} {
  if (navigationIcon === 'close') {
    return { icon: 'close', accessibilityLabel: 'Close' }
  }

  return { icon: getBackIcon(), accessibilityLabel: 'Go back' }
}

// A tooltip renders through a portal. Without a `PortalHost` the bar keeps
// its bare buttons, so an app with no host gets no portal warning from it.
function withTooltip(
  button: ReactElement,
  text: string | false,
  hasPortalHost: boolean,
  hostName: string | undefined,
): ReactElement {
  if (!hasPortalHost || !text) return button
  return (
    <Tooltip anchor={button} hostName={hostName}>
      {text}
    </Tooltip>
  )
}

const titleVariantBySize: Record<AppBarSize, TypographyVariant> = {
  small: 'titleLarge',
  medium: 'headlineSmall',
  large: 'headlineMedium',
}
// Compose `AppBarSmallTokens`, `AppBarMediumFlexibleTokens` and
// `AppBarLargeFlexibleTokens`. The baseline medium and large bars have no
// subtitle in the spec, so they take the subtitle of the flexible bars.
const subtitleVariantBySize: Record<AppBarSize, TypographyVariant> = {
  small: 'labelMedium',
  medium: 'labelLarge',
  large: 'titleMedium',
}
// The flexible bars grow by this much when they carry a subtitle: medium
// 112 → 136dp, large 120 → 152dp. The baseline bars take the same growth.
const subtitleExtraHeightBySize: Record<AppBarSize, number> = {
  small: 0,
  medium: 24,
  large: 32,
}
// The header role and the level are set at each use: `Typography` takes
// `level`, and the collapsing `Animated.Text` takes the two props by hand.
// A level-less header renders as `<h1>` on the web, so the level is not
// optional there.
const APP_BAR_TEXT_PROPS = {
  numberOfLines: 1,
  ellipsizeMode: 'tail',
} as const

function resolveSize(variant: AppBarProps['variant']): AppBarSize {
  if (variant === 'medium' || variant === 'large') {
    return variant
  }

  return 'small'
}

// The side insets keep the title and the actions clear of the notch in
// landscape, see `insetSides`. The top inset is opt-in, see `insetTop`.
function withInsets(
  edges: Edge[],
  content: ReactNode,
  style: AnimatedViewStyle,
) {
  return (
    <AnimatedSafeAreaView edges={edges} style={style}>
      {content}
    </AnimatedSafeAreaView>
  )
}

function measureWidth(event: LayoutChangeEvent): number {
  return Math.round(event.nativeEvent.layout.width)
}

export function AppBar({
  title,
  subtitle,
  variant = 'small',
  colorScheme = 'surface',
  canGoBack = false,
  navigationIcon = 'back',
  onBackPress,
  tooltipHostName,
  insetTop = false,
  insetSides = true,
  elevated = false,
  leading,
  trailing,
  actions,
  containerColor,
  contentColor,
  titleStyle,
  subtitleStyle,
  titleLevel = 1,
  scrollOffset,
  style,
  ...rest
}: AppBarProps) {
  const theme = useMaterialTheme()
  const topAppBar = theme.topAppBar ?? defaultTopAppBarTokens
  const { fontScale } = useWindowDimensions()
  const hasPortalHost = useContext(PortalContext) !== null
  const schemeColors = useMemo(
    () => getColorSchemeColors(theme, colorScheme),
    [theme, colorScheme],
  )
  const resolvedContentColor = contentColor ?? schemeColors.contentColor
  const resolvedTrailingIconColor =
    contentColor ?? schemeColors.trailingIconColor
  const styles = useMemo(
    () => createStyles(theme, schemeColors),
    [theme, schemeColors],
  )
  const [measuredLeadingWidth, setLeadingWidth] = useState(0)
  const [measuredActionsWidth, setActionsWidth] = useState(0)
  const [barWidth, setBarWidth] = useState(0)
  const [titleWidth, setTitleWidth] = useState(0)
  // The slots report their widths in `onLayout`, after the first paint. A
  // filled slot is at least one icon frame wide, so the title starts from that
  // width and doesn't paint over the navigation icon until then.
  const hasLeading = Boolean(leading) || canGoBack
  const hasActions = Boolean(trailing) || Boolean(actions?.length)
  const leadingWidth = Math.max(
    measuredLeadingWidth,
    hasLeading ? topAppBar.iconFrameSize : 0,
  )
  const actionsWidth = Math.max(
    measuredActionsWidth,
    hasActions ? topAppBar.iconFrameSize : 0,
  )
  const titleColorStyle = useMemo(
    () => ({ color: resolvedContentColor }),
    [resolvedContentColor],
  )
  const size = resolveSize(variant)
  const titleVariant = titleVariantBySize[size]
  const subtitleVariant = subtitleVariantBySize[size]
  const hasSubtitle = Boolean(subtitle)
  const isCenterAligned = variant === 'center-aligned'
  const isExpanded = size !== 'small'
  const collapsedTitleType = theme.typography.titleLarge
  const collapsedSubtitleType = theme.typography.labelMedium
  const collapsedTitleLines =
    collapsedTitleType.lineHeight +
    (hasSubtitle ? collapsedSubtitleType.lineHeight : 0)
  // Each bar is 64dp high when it is small or collapsed, so at a large text
  // size its title block stops growing where it fills the 64dp: smaller than
  // the user's size, but not clipped. The scale rounds down to two decimals,
  // because the platform rounds each scaled line height.
  const textMaxScale =
    Math.floor((topAppBar.smallContainerHeight / collapsedTitleLines) * 100) /
    100
  // The scale of the text on the screen. The height of an expanded bar and
  // the box of a collapsing title follow it. Android 14 and later scale a
  // large font by less than `fontScale`, so there the bar can be a few dp
  // taller than its title needs, but it never clips the title.
  const textScale = Math.min(fontScale, textMaxScale)
  // Same geometry as the Compose Material 3 `TopAppBarLayout`: each side slot
  // and the title carry `horizontalPadding`, so the title starts 16dp from
  // the edge with no leading content and 56dp after a 48dp navigation icon.
  const titleStartInset =
    Math.max(
      topAppBar.titleStartInset,
      topAppBar.horizontalPadding + leadingWidth,
    ) + topAppBar.horizontalPadding
  const compactTitleEndInset = 2 * topAppBar.horizontalPadding + actionsWidth
  // Compose `TopAppBarLayout` centring: the title keeps the whole width
  // between the two slots and sits at the screen's centre while it fits
  // there; a title that would run under a slot shifts off centre instead of
  // losing width to a symmetric inset. Both widths come from `onLayout`, so
  // the first frame starts at the leading slot.
  const centeredTitleOffset = Math.max(
    0,
    Math.min(
      (barWidth - titleWidth) / 2 - titleStartInset,
      barWidth - titleStartInset - compactTitleEndInset - titleWidth,
    ),
  )
  // One-sided insets take keys from `resolveLogicalKey`: react-native-web
  // resolves a logical key from a locale context that defaults to LTR, so a
  // plain `{ start }` object sits at the left edge under `dir="rtl"`. The keys
  // resolve on each render, not in a memo, so the insets follow a runtime
  // change of the document `dir`.
  const marginStartKey = resolveLogicalKey('marginStart')
  const paddingStartKey = resolveLogicalKey('paddingStart')
  const paddingEndKey = resolveLogicalKey('paddingEnd')
  const startKey = resolveLogicalKey('start')
  const endKey = resolveLogicalKey('end')
  const centeredTitleOffsetStyle = useMemo<ViewStyle>(
    () => ({ [marginStartKey]: centeredTitleOffset }),
    [marginStartKey, centeredTitleOffset],
  )
  const onBarLayout = useCallback((event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width)
  }, [])
  const onTitleLayout = useCallback((event: LayoutChangeEvent) => {
    setTitleWidth(event.nativeEvent.layout.width)
  }, [])
  // The expanded row of a medium or large bar has no leading content in
  // MD3, so its title aligns under the navigation icon.
  const expandedTitleStartInset =
    topAppBar.titleStartInset + topAppBar.horizontalPadding
  const expandedTitleInsetStyle = useMemo<ViewStyle>(
    () => ({
      [paddingStartKey]: expandedTitleStartInset,
      [paddingEndKey]: theme.spacing.md,
    }),
    [paddingStartKey, paddingEndKey, expandedTitleStartInset, theme.spacing.md],
  )
  const overlayTitleInsetStyle = useMemo<ViewStyle>(
    () => ({
      [startKey]: titleStartInset,
      [endKey]: compactTitleEndInset,
    }),
    [startKey, endKey, titleStartInset, compactTitleEndInset],
  )

  // MD3 collapse-on-scroll (medium/large only): the bar collapses to the
  // small (64dp) form over a scroll distance equal to the height it loses,
  // while the title interpolates position and type scale
  // (headlineSmall/headlineMedium → titleLarge). Everything is derived from
  // `scrollOffset` on the UI thread — no JS-side scroll listener needed.
  const collapsible = isExpanded && scrollOffset != null
  const expandedTitleType = theme.typography[titleVariant]
  const expandedSubtitleType = theme.typography[subtitleVariant]
  const expandedTitleBlockHeight =
    (expandedTitleType.lineHeight +
      (hasSubtitle ? expandedSubtitleType.lineHeight : 0)) *
    textScale
  const collapsedTitleBlockHeight = collapsedTitleLines * textScale
  const titleBottomPadding =
    size === 'large'
      ? topAppBar.largeTitleBottomPadding
      : topAppBar.mediumTitleBottomPadding
  // The expanded title rises to the bottom edge of the 48dp side slots, 56dp
  // from the top, and no higher. At a large text size the bar grows instead,
  // so the title never covers an icon of the top row. At the default size
  // the token height is at least this tall, so the bar keeps its MD3 height.
  const sideSlotBottom =
    (topAppBar.topRowHeight + topAppBar.sideSlotMinHeight) / 2
  const expandedHeight = Math.max(
    (size === 'large'
      ? topAppBar.largeContainerHeight
      : topAppBar.mediumContainerHeight) +
      (hasSubtitle ? subtitleExtraHeightBySize[size] : 0),
    Math.ceil(sideSlotBottom + expandedTitleBlockHeight + titleBottomPadding),
  )
  const expandedContainerStyle = useMemo<ViewStyle>(
    () => ({ height: expandedHeight }),
    [expandedHeight],
  )
  const collapseRange = Math.max(
    1,
    expandedHeight - topAppBar.smallContainerHeight,
  )
  const restOffset = useMotionValue(0)
  // Gate on `collapsible` so a scrollOffset passed to a small/center-aligned
  // bar stays inert (no collapse, no scroll-driven tonal shift).
  const collapseSource = collapsible && scrollOffset ? scrollOffset : restOffset
  const collapseProgress = useTransform(
    collapseSource,
    [0, collapseRange],
    [0, 1],
  )

  // Rest geometry of the expanded title block, the title and the subtitle
  // (bottom-aligned with the variant's bottom padding), and the collapsed
  // target (centered in the 64dp top row, matching the small variant's
  // overlay title exactly). Both blocks take the text scale, so the block
  // keeps the scaled text centered.
  const expandedTitleTop =
    expandedHeight - titleBottomPadding - expandedTitleBlockHeight
  const collapsedTitleTop =
    (topAppBar.topRowHeight - collapsedTitleBlockHeight) / 2
  const expandedTitleEndInset = theme.spacing.md

  const containerCollapseStyle = useInterpolatedStyle(collapseProgress, {
    height: [expandedHeight, topAppBar.smallContainerHeight],
  })
  // Stays hand-rolled: `start` and `end` are logical (RTL-aware) insets,
  // which aren't among `useInterpolatedStyle`'s numeric keys. The keys are
  // resolved outside the worklet, and physical on the web: see
  // `resolveAnimatedInsetKey`.
  const collapseStartKey = resolveAnimatedInsetKey('start')
  const collapseEndKey = resolveAnimatedInsetKey('end')
  const titleContainerCollapseStyle = useAnimatedStyle(() => {
    'worklet'
    return {
      [collapseStartKey]: interpolate(
        collapseProgress.value,
        [0, 1],
        [expandedTitleStartInset, titleStartInset],
      ),
      top: interpolate(
        collapseProgress.value,
        [0, 1],
        [expandedTitleTop, collapsedTitleTop],
      ),
      height: interpolate(
        collapseProgress.value,
        [0, 1],
        [expandedTitleBlockHeight, collapsedTitleBlockHeight],
      ),
      [collapseEndKey]: interpolate(
        collapseProgress.value,
        [0, 1],
        [expandedTitleEndInset, compactTitleEndInset],
      ),
    }
  })
  const titleTextCollapseStyle = useInterpolatedStyle(collapseProgress, {
    fontSize: [expandedTitleType.fontSize, collapsedTitleType.fontSize],
    lineHeight: [expandedTitleType.lineHeight, collapsedTitleType.lineHeight],
  })
  const subtitleTextCollapseStyle = useInterpolatedStyle(collapseProgress, {
    fontSize: [expandedSubtitleType.fontSize, collapsedSubtitleType.fontSize],
    lineHeight: [
      expandedSubtitleType.lineHeight,
      collapsedSubtitleType.lineHeight,
    ],
    letterSpacing: [
      expandedSubtitleType.letterSpacing,
      collapsedSubtitleType.letterSpacing,
    ],
  })

  const leadingContent = useMemo(() => {
    if (leading) {
      return <View style={styles.slotContent}>{leading}</View>
    }

    if (!canGoBack) {
      return null
    }

    const navigationButton = getNavigationButton(navigationIcon)

    return (
      <View style={styles.iconFrame}>
        {withTooltip(
          <IconButton
            icon={navigationButton.icon}
            size="small"
            variant="standard"
            accessibilityLabel={navigationButton.accessibilityLabel}
            onPress={onBackPress}
          />,
          navigationButton.accessibilityLabel,
          hasPortalHost,
          tooltipHostName,
        )}
      </View>
    )
  }, [
    canGoBack,
    hasPortalHost,
    tooltipHostName,
    navigationIcon,
    leading,
    onBackPress,
    styles.iconFrame,
    styles.slotContent,
  ])

  const actionsContent = useMemo(() => {
    if (trailing) {
      return <View style={styles.slotContent}>{trailing}</View>
    }

    if (!actions || actions.length === 0) {
      return null
    }

    // Key each action by its position. A toggle action changes its icon or
    // its label, and a key from either one mounted a new button on each
    // press, so the focus and the tooltip went away.
    return (
      <View style={styles.slotContent}>
        {actions.map((action, index) => {
          if (action.label !== undefined) {
            return (
              <Button
                key={index}
                variant="text"
                contentColor={resolvedContentColor}
                onPress={action.onPress}
                disabled={action.disabled}
                accessibilityLabel={action.accessibilityLabel}
              >
                {action.label}
              </Button>
            )
          }

          return (
            <View key={index} style={styles.iconFrame}>
              {withTooltip(
                <IconButton
                  icon={action.icon}
                  size="small"
                  variant="standard"
                  accessibilityLabel={action.accessibilityLabel}
                  onPress={action.onPress}
                  disabled={action.disabled}
                />,
                action.tooltip ?? action.accessibilityLabel,
                hasPortalHost,
                tooltipHostName,
              )}
            </View>
          )
        })}
      </View>
    )
  }, [
    actions,
    hasPortalHost,
    tooltipHostName,
    resolvedContentColor,
    styles.iconFrame,
    styles.slotContent,
    trailing,
  ])

  const onLeadingLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = measureWidth(event)

    setLeadingWidth((currentWidth) => {
      if (currentWidth === nextWidth) {
        return currentWidth
      }

      return nextWidth
    })
  }, [])

  const onActionsLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = measureWidth(event)

    setActionsWidth((currentWidth) => {
      if (currentWidth === nextWidth) {
        return currentWidth
      }

      return nextWidth
    })
  }, [])

  // The built-in buttons read their color from these contexts, not from
  // `iconColor`, so their hover and press layers derive from the slot color.
  const topRow = (
    <View style={styles.topRow}>
      <AppBarContentColorContext.Provider value={resolvedContentColor}>
        <View
          collapsable={false}
          onLayout={onLeadingLayout}
          style={styles.sideSlot}
        >
          {leadingContent}
        </View>
      </AppBarContentColorContext.Provider>
      <View style={styles.topRowSpacer} />
      <AppBarContentColorContext.Provider value={resolvedTrailingIconColor}>
        <View
          collapsable={false}
          onLayout={onActionsLayout}
          style={styles.sideSlot}
        >
          {actionsContent}
        </View>
      </AppBarContentColorContext.Provider>
    </View>
  )

  // M3 surface tonal shift on scroll uses the medium1 (250 ms) duration on
  // the standard curve.
  const elevatedTransition = useMemo(
    () => ({
      type: 'timing' as const,
      duration: theme.motion.durationMedium1,
      easing: cubicBezier(theme.motion.easingStandard),
    }),
    [theme.motion],
  )
  const elevatedProgress = useAnimation(elevated ? 1 : 0, elevatedTransition)
  // A collapsible bar drives the tonal shift from the scroll position (the
  // shift completes with the collapse); `elevated` still forces it on.
  const surfaceProgress = useTransform(() => {
    'worklet'
    return Math.max(elevatedProgress.value, collapseProgress.value)
  })
  // A `containerColor` override applies to both the resting and elevated
  // states, so the transition endpoints collapse to the override — the
  // animated layer can then never stomp it mid-transition.
  const animatedSurfaceStyle = useColorTransition(
    surfaceProgress,
    containerColor
      ? [containerColor, containerColor]
      : [schemeColors.containerColor, schemeColors.elevatedContainerColor],
  )

  const containerOverride = containerColor
    ? ({ backgroundColor: containerColor } as ViewStyle)
    : undefined
  const sideEdges = barSideEdges(insetSides)
  const sideInsetBleed = useSideInsetBleed(sideEdges)
  const insetEdges = useMemo(
    () => barEdges(sideEdges, insetTop ? 'top' : undefined),
    [sideEdges, insetTop],
  )
  const rootStyle: AnimatedViewStyle = [
    styles.root,
    animatedSurfaceStyle,
    containerOverride,
    style,
    sideInsetBleed,
  ]
  const safeAreaStyle: AnimatedViewStyle = [
    styles.safeArea,
    animatedSurfaceStyle,
    containerOverride,
  ]

  const titleAlignStyle = isCenterAligned
    ? styles.centeredTitle
    : styles.startAlignedTitle
  const subtitleNode = hasSubtitle ? (
    <Typography
      {...APP_BAR_TEXT_PROPS}
      variant={subtitleVariant}
      maxFontSizeMultiplier={textMaxScale}
      style={[
        styles.title,
        styles.subtitleColor,
        titleAlignStyle,
        subtitleStyle,
      ]}
    >
      {subtitle}
    </Typography>
  ) : null

  if (isExpanded) {
    // Collapsible: the container height and the title's position/type scale
    // are scroll-driven, so the title lives in an absolutely-positioned
    // animated container instead of the static flex layout. Fully collapsed
    // it matches the small variant's overlay title geometry exactly.
    // Note: like every animated component in the library, the animated
    // fontSize/lineHeight win over a static override in `titleStyle` once
    // the animation updates.
    const content = collapsible ? (
      <Animated.View
        style={[
          styles.expandedContainer,
          expandedContainerStyle,
          containerCollapseStyle,
        ]}
      >
        {topRow}
        <Animated.View
          style={[
            styles.collapsibleTitleContainer,
            titleContainerCollapseStyle,
          ]}
        >
          <Animated.Text
            {...APP_BAR_TEXT_PROPS}
            accessibilityRole="header"
            aria-level={titleLevel}
            maxFontSizeMultiplier={textMaxScale}
            style={[
              expandedTitleType,
              styles.title,
              titleColorStyle,
              styles.startAlignedTitle,
              titleTextCollapseStyle,
              titleStyle,
            ]}
          >
            {title}
          </Animated.Text>
          {hasSubtitle ? (
            <Animated.Text
              {...APP_BAR_TEXT_PROPS}
              maxFontSizeMultiplier={textMaxScale}
              style={[
                expandedSubtitleType,
                styles.title,
                styles.subtitleColor,
                styles.startAlignedTitle,
                subtitleTextCollapseStyle,
                subtitleStyle,
              ]}
            >
              {subtitle}
            </Animated.Text>
          ) : null}
        </Animated.View>
      </Animated.View>
    ) : (
      <View style={[styles.expandedContainer, expandedContainerStyle]}>
        {topRow}
        <View
          style={[
            styles.expandedTitleContainer,
            size === 'large'
              ? styles.largeTitlePadding
              : styles.mediumTitlePadding,
            expandedTitleInsetStyle,
          ]}
        >
          <Typography
            {...APP_BAR_TEXT_PROPS}
            level={titleLevel}
            variant={titleVariant}
            maxFontSizeMultiplier={textMaxScale}
            style={[
              styles.title,
              titleColorStyle,
              styles.startAlignedTitle,
              titleStyle,
            ]}
          >
            {title}
          </Typography>
          {subtitleNode}
        </View>
      </View>
    )

    // `banner` renders `<header>` on the web: the bar is the page header.
    // Inside `<main>` it is a plain header, not a landmark. `role` in the
    // props replaces it.
    return (
      <Animated.View role="banner" {...rest} style={rootStyle}>
        {withInsets(insetEdges, content, safeAreaStyle)}
      </Animated.View>
    )
  }

  const titleBlock = (
    <>
      <Typography
        {...APP_BAR_TEXT_PROPS}
        level={titleLevel}
        variant={titleVariant}
        maxFontSizeMultiplier={textMaxScale}
        style={[styles.title, titleColorStyle, titleAlignStyle, titleStyle]}
      >
        {title}
      </Typography>
      {subtitleNode}
    </>
  )

  const content = (
    <View style={styles.smallContainer} onLayout={onBarLayout}>
      {topRow}
      <View
        style={[
          styles.overlayTitleContainer,
          overlayTitleInsetStyle,
          isCenterAligned ? styles.centeredTitleRow : undefined,
        ]}
      >
        {isCenterAligned ? (
          <View
            style={[styles.centeredTitleNode, centeredTitleOffsetStyle]}
            onLayout={onTitleLayout}
          >
            {titleBlock}
          </View>
        ) : (
          titleBlock
        )}
      </View>
    </View>
  )

  return (
    <Animated.View role="banner" {...rest} style={rootStyle}>
      {withInsets(insetEdges, content, safeAreaStyle)}
    </Animated.View>
  )
}
