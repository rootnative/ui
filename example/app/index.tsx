import { useTheme } from '@rootnative/core'
import {
  Avatar,
  Badge,
  Box,
  Button,
  ButtonGroup,
  Card,
  Checkbox,
  Chip,
  CircularProgress,
  Column,
  Container,
  Divider,
  FAB,
  FABMenu,
  Grid,
  Icon,
  IconButton,
  LinearProgress,
  ListItem,
  LoadingIndicator,
  Radio,
  Row,
  SearchBar,
  Skeleton,
  Slider,
  SplitButton,
  Switch,
  Tabs,
  TextField,
  Typography,
} from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import type { PageMeta } from '@rootnative/seo'
import { PageHead } from '@rootnative/seo/expo-router'
import { webSite } from '@rootnative/seo/schema'
import { Link, useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useMemo, useState } from 'react'
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native'
import { matchesQuery, sections, totalComponents } from '../src/catalog'
import { firstPaint } from '../src/first-paint'
import { pageMetadata } from '../src/metadata'
import {
  BreakpointCase,
  useBreakpointStyle,
  useBreakpointTypography,
} from '../src/responsive'
import { SHOWCASE_PATH } from '../src/showcase'
import { site } from '../src/site'
import { useHydrated } from '../src/use-hydrated'

const HOME_META: PageMeta = {
  title: site.name,
  description:
    'React Native components in your design, Material Design 3 by default. Browse every component of Root Native UI in the browser.',
  url: '/',
  jsonLd: [webSite({ name: site.name, url: site.url })],
}

function Preview({ label, theme }: { label: string; theme: MaterialTheme }) {
  switch (label) {
    case 'Typography':
      return (
        <Column align="center" gap="xs">
          <Typography variant="displaySmall">Aa</Typography>
          <Typography variant="labelSmall" style={previewMutedText(theme)}>
            Type scale
          </Typography>
        </Column>
      )
    case 'Layout':
      return (
        <Column gap="xs">
          <Row gap="xs">
            <Box bg={theme.colors.primary} style={previewStyles.swatch} />
            <Box bg={theme.colors.secondary} style={previewStyles.swatch} />
            <Box bg={theme.colors.tertiary} style={previewStyles.swatch} />
          </Row>
          <Row gap="xs">
            <Box
              bg={theme.colors.primaryContainer}
              style={previewStyles.swatch}
            />
            <Box
              bg={theme.colors.secondaryContainer}
              style={previewStyles.swatch}
            />
            <Box
              bg={theme.colors.tertiaryContainer}
              style={previewStyles.swatch}
            />
          </Row>
        </Column>
      )
    case 'RTL':
      return (
        <Row gap="md" align="center">
          <Icon
            source="format-pilcrow-arrow-left"
            size={32}
            color={theme.colors.primary}
          />
          <Icon
            source="swap-horizontal"
            size={20}
            color={theme.colors.onSurfaceVariant}
          />
          <Icon
            source="format-pilcrow-arrow-right"
            size={32}
            color={theme.colors.tertiary}
          />
        </Row>
      )
    case 'i18n':
      return (
        <Row gap="sm" align="center">
          <Icon source="translate" size={32} color={theme.colors.primary} />
          <Typography variant="labelLarge">EN · DE</Typography>
        </Row>
      )
    case 'Dynamic color':
      return (
        <Row gap="sm" align="center">
          <Icon source="palette" size={32} color={theme.colors.primary} />
          <Icon source="wallpaper" size={24} color={theme.colors.tertiary} />
        </Row>
      )
    case 'Button':
      return (
        <Column gap="xs">
          <Button variant="filled">Filled</Button>
          <Button variant="outlined">Outlined</Button>
        </Column>
      )
    case 'ButtonGroup':
      return (
        <ButtonGroup
          variant="connected"
          selectionMode="single"
          size="extraSmall"
          defaultValue="b"
          items={[
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
            { value: 'c', label: 'C' },
          ]}
        />
      )
    case 'SplitButton':
      return (
        <SplitButton
          size="extraSmall"
          trailingAccessibilityLabel="More options"
        >
          Save
        </SplitButton>
      )
    case 'IconButton':
      return (
        <Row gap="sm" align="center">
          <IconButton
            icon="heart-outline"
            variant="filled"
            accessibilityLabel="Like (filled)"
          />
          <IconButton
            icon="heart-outline"
            variant="tonal"
            accessibilityLabel="Like (tonal)"
          />
          <IconButton
            icon="heart-outline"
            variant="outlined"
            accessibilityLabel="Like (outlined)"
          />
        </Row>
      )
    case 'FAB':
      return (
        <Row gap="sm" wrap align="center" justify="center">
          <FAB icon="plus" accessibilityLabel="Add" />
          <FAB icon="pencil-outline" label="Edit" />
        </Row>
      )
    case 'FABMenu':
      return (
        <FABMenu icon="plus" accessibilityLabel="Add" defaultOpen>
          <FABMenu.Item icon="image-outline" label="Photo" />
        </FABMenu>
      )
    case 'Chip':
      return (
        <Row gap="xs" wrap justify="center">
          <Chip variant="filter" selected>
            Selected
          </Chip>
          <Chip variant="assist">Assist</Chip>
        </Row>
      )
    case 'TextField':
      return (
        <View style={previewStyles.fieldWrapper}>
          <TextField label="Email" variant="outlined" />
        </View>
      )
    case 'SearchBar':
      return (
        <View style={previewStyles.fieldWrapper}>
          <SearchBar placeholder="Search" />
        </View>
      )
    case 'SearchView':
      return (
        <Icon
          source="text-box-search-outline"
          size={48}
          color={theme.colors.primary}
        />
      )
    case 'Keyboard Wrapper':
      return (
        <Icon
          source="keyboard-outline"
          size={48}
          color={theme.colors.primary}
        />
      )
    case 'Switch':
      return (
        <Row gap="md" align="center">
          <Switch value={true} />
          <Switch value={false} />
        </Row>
      )
    case 'Checkbox':
      return (
        <Row gap="md" align="center">
          <Checkbox value={true} />
          <Checkbox value={false} />
        </Row>
      )
    case 'Radio':
      return (
        <Row gap="md" align="center">
          <Radio value={true} />
          <Radio value={false} />
        </Row>
      )
    case 'Slider':
      return (
        <View style={previewStyles.sliderWrapper}>
          <Slider value={0.6} />
        </View>
      )
    case 'AppBar':
      return (
        <Row
          bg={theme.colors.surfaceContainer}
          style={previewStyles.appBar}
          align="center"
          gap="sm"
          px="sm"
        >
          <Box bg={theme.colors.onSurface} style={previewStyles.appBarHandle} />
          <View style={previewStyles.appBarSpacer}>
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.appBarTitle}
            />
          </View>
          <Box bg={theme.colors.onSurface} style={previewStyles.appBarHandle} />
          <Box bg={theme.colors.onSurface} style={previewStyles.appBarHandle} />
        </Row>
      )
    case 'BottomAppBar':
      return (
        <Row
          bg={theme.colors.surfaceContainer}
          style={previewStyles.appBar}
          align="center"
          gap="sm"
          px="sm"
        >
          <Box bg={theme.colors.onSurface} style={previewStyles.appBarHandle} />
          <Box bg={theme.colors.onSurface} style={previewStyles.appBarHandle} />
          <Box bg={theme.colors.onSurface} style={previewStyles.appBarHandle} />
          <View style={previewStyles.appBarSpacer} />
          <Box
            bg={theme.colors.secondaryContainer}
            style={previewStyles.bottomAppBarFab}
          />
        </Row>
      )
    case 'Toolbar':
      return (
        <Row
          bg={theme.colors.primaryContainer}
          style={previewStyles.toolbar}
          align="center"
          gap="xs"
          px="sm"
        >
          <Box
            bg={theme.colors.surfaceContainer}
            style={previewStyles.toolbarSelected}
          />
          <Box
            bg={theme.colors.onPrimaryContainer}
            style={previewStyles.appBarHandle}
          />
          <Box
            bg={theme.colors.onPrimaryContainer}
            style={previewStyles.appBarHandle}
          />
        </Row>
      )
    case 'Card':
      return (
        <View style={previewStyles.cardMini}>
          <Card variant="elevated">
            <Column p="sm" gap="xs">
              <Typography variant="labelLarge">Card title</Typography>
              <Typography variant="labelSmall" style={previewMutedText(theme)}>
                Supporting line
              </Typography>
            </Column>
          </Card>
        </View>
      )
    case 'Carousel':
      return (
        <Row gap="xs" align="stretch" style={previewStyles.carouselWrapper}>
          <Box
            bg={theme.colors.primaryContainer}
            style={previewStyles.carouselLarge}
          />
          <Box
            bg={theme.colors.tertiaryContainer}
            style={previewStyles.carouselMedium}
          />
          <Box
            bg={theme.colors.secondaryContainer}
            style={previewStyles.carouselSmall}
          />
        </Row>
      )
    case 'List':
      return (
        <Column style={previewStyles.listMini} gap="xs">
          <ListItem
            leadingContent={<Avatar size="extraSmall" label="JD" />}
            headlineText="Jane Doe"
            supportingText="Online"
          />
          <ListItem
            leadingContent={<Avatar size="extraSmall" label="AK" />}
            headlineText="Alex Kim"
          />
        </Column>
      )
    case 'Divider':
      return (
        <Column style={previewStyles.dividerWrapper} gap="sm">
          <Divider />
          <Divider insetStart={24} insetEnd={24} />
          <Row align="center" style={previewStyles.dividerRow}>
            <Box
              bg={theme.colors.surfaceContainerHighest}
              style={previewStyles.dividerBlock}
            />
            <Divider orientation="vertical" />
            <Box
              bg={theme.colors.surfaceContainerHighest}
              style={previewStyles.dividerBlock}
            />
          </Row>
        </Column>
      )
    case 'Avatar':
      return (
        <Row gap="sm" align="center">
          <Avatar size="small" label="JD" />
          <Avatar size="medium" label="AK" />
          <Avatar size="small" icon="account" />
        </Row>
      )
    case 'Badge':
      return (
        <Row gap="lg" align="center">
          <Badge>
            <Icon
              source="bell-outline"
              size={24}
              color={theme.colors.onSurfaceVariant}
            />
          </Badge>
          <Badge label={3}>
            <Icon
              source="email-outline"
              size={24}
              color={theme.colors.onSurfaceVariant}
            />
          </Badge>
          <Badge label={1200}>
            <Icon
              source="message-outline"
              size={24}
              color={theme.colors.onSurfaceVariant}
            />
          </Badge>
        </Row>
      )
    case 'Progress':
      return (
        <Column gap="md" align="center" style={previewStyles.progressWrapper}>
          <LinearProgress progress={0.65} />
          <CircularProgress progress={0.5} size={36} />
        </Column>
      )
    case 'Loading Indicator':
      return (
        <Row gap="lg" align="center">
          <LoadingIndicator progress={1} />
          <LoadingIndicator contained progress={1} />
        </Row>
      )
    case 'Skeleton':
      return (
        <Column gap="sm" style={previewStyles.skeletonWrapper}>
          <Row gap="sm" align="center">
            <Skeleton shape="circle" width={24} height={24} />
            <Skeleton width={80} height={10} />
          </Row>
          <Skeleton height={8} />
          <Skeleton width="70%" height={8} />
        </Column>
      )
    case 'Dialog':
      return (
        <View style={previewStyles.dialogWrapper}>
          <Box bg={theme.colors.scrim} style={previewStyles.dialogScrim} />
          <Box
            bg={theme.colors.surfaceContainerHigh}
            style={previewStyles.dialogSurface}
          >
            <Box
              bg={theme.colors.onSurface}
              style={previewStyles.dialogHeadline}
            />
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.dialogLine}
            />
            <Box bg={theme.colors.primary} style={previewStyles.dialogAction} />
          </Box>
        </View>
      )
    case 'BottomSheet':
      return (
        <View style={previewStyles.bottomSheetWrapper}>
          <Box bg={theme.colors.scrim} style={previewStyles.dialogScrim} />
          <Box
            bg={theme.colors.surfaceContainerLow}
            style={previewStyles.bottomSheetSurface}
          >
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.bottomSheetHandle}
            />
            <Box
              bg={theme.colors.onSurface}
              style={previewStyles.dialogHeadline}
            />
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.dialogLine}
            />
          </Box>
        </View>
      )
    case 'SideSheet':
      return (
        <View style={previewStyles.sideSheetWrapper}>
          <Box bg={theme.colors.scrim} style={previewStyles.dialogScrim} />
          <Box
            bg={theme.colors.surfaceContainerLow}
            style={previewStyles.sideSheetSurface}
          >
            <Row align="center" justify="space-between">
              <Box
                bg={theme.colors.onSurface}
                style={previewStyles.sideSheetHeadline}
              />
              <Box
                bg={theme.colors.onSurfaceVariant}
                style={previewStyles.sideSheetClose}
              />
            </Row>
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.dialogLine}
            />
            <View style={previewStyles.appBarSpacer} />
            <Box
              bg={theme.colors.primary}
              style={previewStyles.sideSheetAction}
            />
          </Box>
        </View>
      )
    case 'Snackbar':
      return (
        <View style={previewStyles.snackbarWrapper}>
          <Box
            bg={theme.colors.inverseSurface}
            style={previewStyles.snackbarSurface}
          >
            <Box
              bg={theme.colors.inverseOnSurface}
              style={previewStyles.snackbarLabel}
            />
            <Box
              bg={theme.colors.inversePrimary}
              style={previewStyles.snackbarAction}
            />
          </Box>
        </View>
      )
    case 'Menu':
      return (
        <View style={previewStyles.menuWrapper}>
          <Box bg={theme.colors.onSurface} style={previewStyles.menuHandle} />
          <Box
            bg={theme.colors.surfaceContainer}
            style={previewStyles.menuSurface}
          >
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.menuItemLine}
            />
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.menuItemLineShort}
            />
            <Box
              bg={theme.colors.outlineVariant}
              style={previewStyles.menuRule}
            />
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.menuItemLine}
            />
          </Box>
        </View>
      )
    case 'Tabs':
      return (
        <Column gap="xs" style={previewStyles.tabsWrapper}>
          <Row gap="lg" justify="center">
            <Box bg={theme.colors.primary} style={previewStyles.tabsLabel} />
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.tabsLabelMuted}
            />
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.tabsLabelMuted}
            />
          </Row>
          <Box bg={theme.colors.primary} style={previewStyles.tabsIndicator} />
          <Box
            bg={theme.colors.outlineVariant}
            style={previewStyles.tabsDivider}
          />
        </Column>
      )
    case 'NavigationBar':
      return (
        <Box
          bg={theme.colors.surfaceContainer}
          style={previewStyles.navBarWrapper}
        >
          <Column align="center" gap="xs">
            <Box
              bg={theme.colors.secondaryContainer}
              style={previewStyles.navBarPill}
            >
              <Box
                bg={theme.colors.onSecondaryContainer}
                style={previewStyles.navBarIcon}
              />
            </Box>
            <Box
              bg={theme.colors.secondary}
              style={previewStyles.navBarLabel}
            />
          </Column>
          <Column align="center" gap="xs">
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.navBarIconMuted}
            />
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.navBarLabelMuted}
            />
          </Column>
          <Column align="center" gap="xs">
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.navBarIconMuted}
            />
            <Box
              bg={theme.colors.onSurfaceVariant}
              style={previewStyles.navBarLabelMuted}
            />
          </Column>
        </Box>
      )
    case 'NavigationRail':
      return (
        <Row style={previewStyles.navRailWrapper}>
          <Box
            bg={theme.colors.surfaceContainerLow}
            style={previewStyles.navRail}
          >
            <Column align="center" gap="xs">
              <Box
                bg={theme.colors.secondaryContainer}
                style={previewStyles.navBarPill}
              >
                <Box
                  bg={theme.colors.onSecondaryContainer}
                  style={previewStyles.navBarIcon}
                />
              </Box>
              <Box
                bg={theme.colors.onSurfaceVariant}
                style={previewStyles.navBarIconMuted}
              />
              <Box
                bg={theme.colors.onSurfaceVariant}
                style={previewStyles.navBarIconMuted}
              />
            </Column>
          </Box>
          <Box
            bg={theme.colors.surfaceContainer}
            style={previewStyles.navRailPanel}
          />
        </Row>
      )
    case 'NavigationDrawer':
      return (
        <Box
          bg={theme.colors.surfaceContainerLow}
          style={previewStyles.navDrawer}
        >
          <Column gap="xs">
            <Row
              align="center"
              gap="xs"
              bg={theme.colors.secondaryContainer}
              style={previewStyles.navDrawerActiveRow}
            >
              <Box
                bg={theme.colors.onSecondaryContainer}
                style={previewStyles.navBarIcon}
              />
              <Box
                bg={theme.colors.onSecondaryContainer}
                style={previewStyles.navDrawerLabel}
              />
            </Row>
            <Row align="center" gap="xs" style={previewStyles.navDrawerRow}>
              <Box
                bg={theme.colors.onSurfaceVariant}
                style={previewStyles.navBarIconMuted}
              />
              <Box
                bg={theme.colors.onSurfaceVariant}
                style={previewStyles.navDrawerLabelMuted}
              />
            </Row>
            <Row align="center" gap="xs" style={previewStyles.navDrawerRow}>
              <Box
                bg={theme.colors.onSurfaceVariant}
                style={previewStyles.navBarIconMuted}
              />
              <Box
                bg={theme.colors.onSurfaceVariant}
                style={previewStyles.navDrawerLabelMuted}
              />
            </Row>
          </Column>
        </Box>
      )
    case 'Icon':
      return (
        <Row gap="md" align="center">
          <Icon source="star" size={20} />
          <Icon source="heart" size={28} color={theme.colors.primary} />
          <Icon source="bell-outline" size={20} color={theme.colors.tertiary} />
        </Row>
      )
    case 'Tooltip':
      return (
        <View style={previewStyles.tooltipWrapper}>
          <Box
            bg={theme.colors.inverseSurface}
            style={previewStyles.tooltipSurface}
          >
            <Box
              bg={theme.colors.inverseOnSurface}
              style={previewStyles.tooltipLabel}
            />
          </Box>
          <Box
            bg={theme.colors.onSurface}
            style={previewStyles.tooltipAnchor}
          />
        </View>
      )
    case 'Portal':
      return (
        <View style={previewStyles.portalWrapper}>
          <Box
            bg={theme.colors.surfaceContainer}
            style={previewStyles.portalSurface}
          />
          <Box
            bg={theme.colors.inverseSurface}
            style={previewStyles.portalToast}
          />
        </View>
      )
    default:
      return null
  }
}

const ALL_CATEGORIES = 'all'

const COLUMNS = { compact: 2, medium: 3, expanded: 4 }
const PADDING = { compact: 16, medium: 24, expanded: 32 }
const PREVIEW_HEIGHT = { compact: 128, medium: 144, expanded: 160 }
const HERO_VARIANT = {
  compact: 'displaySmall',
  medium: 'displayMedium',
  expanded: 'displayLarge',
} as const
const TAGLINE_VARIANT = {
  compact: 'bodyLarge',
  medium: 'titleMedium',
  expanded: 'titleLarge',
} as const
const SECTION_TITLE_VARIANT = {
  compact: 'titleMedium',
  medium: 'titleLarge',
} as const
// All four stats only fit on one line from `expanded` up. Below that they go
// in a 2×2 grid — a wrapping row would strand the `·` separators at the end
// of each line.
const STATS_LAYOUT = { compact: 'grid', expanded: 'row' } as const
// Categories are one choice from five, which is a single-select button
// group in MD3, not a row of filter chips. The five labels need about
// 440dp, so a compact screen gets scrollable tabs instead. From `large` up
// the search and the group share one row.
const CATEGORY_CONTROL = { compact: 'tabs', medium: 'group' } as const
const TOOLBAR_IN_ROW = { compact: false, large: true }

const scrollPadding = (padding: number): ViewStyle => ({
  paddingHorizontal: padding,
  paddingBottom: padding * 2,
})
const heroPadding = (padding: number): ViewStyle => ({ paddingTop: padding })
// Negative margins let the opaque band cover the side gutters, so a card
// that scrolls under the stuck toolbar does not show at its edges.
const toolbarGutter = (padding: number): ViewStyle => ({
  marginHorizontal: -padding,
  paddingHorizontal: padding,
})
const previewBox = (height: number): ViewStyle => ({ height })
const toolbarDirection = (inRow: boolean): ViewStyle =>
  inRow
    ? { flexDirection: 'row', alignItems: 'center', gap: 16 }
    : { flexDirection: 'column', alignItems: 'stretch', gap: 8 }
const searchFlex = (inRow: boolean): ViewStyle => ({
  flexGrow: inRow ? 1 : 0,
  flexShrink: inRow ? 1 : 0,
  flexBasis: inRow ? 0 : 'auto',
})

const previewMutedText = (theme: MaterialTheme) => ({
  color: theme.colors.onSurfaceVariant,
})

export function generateMetadata() {
  return pageMetadata(HOME_META)
}

export default function HomeScreen() {
  const router = useRouter()
  const theme = useTheme<MaterialTheme>()
  const { width } = useWindowDimensions()
  const hydrated = useHydrated()
  // The docs homepage embeds this app in a phone frame with `?embed=1`. Its own
  // hero already carries the same name, tagline and stats, so repeating them
  // inside the frame just pushes every component below the fold.
  // The export has no query, so the static HTML holds the hero. The hydrating
  // render must hold it too, and the embed drops it on the next render.
  const { embed } = useLocalSearchParams<{ embed?: string }>()
  const isEmbedded = hydrated && embed === '1'
  // Two 128px-preview cards need ~190dp each before their contents start
  // truncating — under ~400dp wide the grid drops to a single column. The
  // export server has a 0 wide window, so the rule waits for hydration.
  const columns = hydrated && width < 400 ? 1 : COLUMNS
  const scrollStyle = useBreakpointStyle(PADDING, scrollPadding)
  const heroSlotStyle = useBreakpointStyle(PADDING, heroPadding)
  const toolbarGutterStyle = useBreakpointStyle(PADDING, toolbarGutter)
  const toolbarRowStyle = useBreakpointStyle(TOOLBAR_IN_ROW, toolbarDirection)
  const searchStyle = useBreakpointStyle(TOOLBAR_IN_ROW, searchFlex)
  const previewHeightStyle = useBreakpointStyle(PREVIEW_HEIGHT, previewBox)
  const heroTextStyle = useBreakpointTypography(HERO_VARIANT)
  const taglineTextStyle = useBreakpointTypography(TAGLINE_VARIANT)
  const sectionTitleStyle = useBreakpointTypography(SECTION_TITLE_VARIANT)

  const previewBoxStyle = useMemo(
    () => [
      previewHeightStyle,
      { backgroundColor: theme.colors.surfaceContainerLow },
    ],
    [previewHeightStyle, theme.colors.surfaceContainerLow],
  )
  const captionStyle = useMemo(
    () => ({ color: theme.colors.onSurfaceVariant }),
    [theme.colors.onSurfaceVariant],
  )
  const descriptionStyle = useMemo(
    () => ({ color: theme.colors.onSurfaceVariant, minHeight: 32 }),
    [theme.colors.onSurfaceVariant],
  )
  const dotStyle = useMemo(
    () => ({ color: theme.colors.outlineVariant }),
    [theme.colors.outlineVariant],
  )
  const eyebrowStyle = useMemo(
    () => ({ color: theme.colors.primary }),
    [theme.colors.primary],
  )

  const stats: Array<{ label: string; value: string }> = [
    { value: String(totalComponents), label: 'components' },
    { value: 'iOS · Android · Web', label: 'platforms' },
    { value: 'TypeScript', label: 'first' },
    { value: 'MIT', label: 'license' },
  ]

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string | null>(null)
  const trimmedQuery = query.trim()
  const isFiltering = trimmedQuery.length > 0 || category !== null

  // Sections keep their grouping while filtered — seeing that "Slider" lives
  // under Selection is part of learning the catalog. Empty ones drop out.
  const visibleSections = useMemo(
    () =>
      sections
        .filter((section) => category === null || section.title === category)
        .map((section) => ({
          ...section,
          items: section.items.filter((item) =>
            matchesQuery(item, section.title, trimmedQuery),
          ),
        }))
        .filter((section) => section.items.length > 0),
    [category, trimmedQuery],
  )
  const resultCount = useMemo(
    () =>
      visibleSections.reduce((sum, section) => sum + section.items.length, 0),
    [visibleSections],
  )

  const clearFilters = useCallback(() => {
    setQuery('')
    setCategory(null)
  }, [])

  const categoryItems = useMemo(
    () => [
      { value: ALL_CATEGORIES, label: 'All' },
      ...sections.map((section) => ({
        value: section.title,
        label: section.shortTitle,
      })),
    ],
    [],
  )
  // A single-select group reports `null` when the selected item is pressed
  // again. That clears the category, the same as pressing "All".
  const selectCategory = useCallback((value: string | null) => {
    setCategory(value === null || value === ALL_CATEGORIES ? null : value)
  }, [])

  const toolbarStyle = useMemo(
    () => [toolbarGutterStyle, { backgroundColor: theme.colors.surface }],
    [toolbarGutterStyle, theme.colors.surface],
  )

  return (
    <>
      {/*
        The head sits outside the ScrollView on purpose. It renders no view,
        but it still counts as a child, and a child before the hero moves the
        sticky index onto the hero.
      */}
      <PageHead {...HOME_META} />
      <ScrollView
        contentContainerStyle={[styles.scroll, scrollStyle]}
        // The toolbar is child 1. The hero slot is child 0 and always renders,
        // even empty in the embed, so the index does not move.
        stickyHeaderIndices={[1]}
      >
        <Container width="large" style={heroSlotStyle}>
          {isEmbedded ? null : (
            <Column gap="md" style={styles.hero}>
              <Row gap="xs" align="center">
                <Icon
                  source="palette-outline"
                  size={18}
                  color={theme.colors.primary}
                  aria-hidden
                />
                <Typography variant="labelLarge" style={eyebrowStyle}>
                  Material Design 3 by default
                </Typography>
              </Row>
              <Typography
                {...firstPaint('title')}
                level={2}
                variant={HERO_VARIANT.compact}
                style={heroTextStyle}
              >
                Root Native UI
              </Typography>
              <Typography
                {...firstPaint('intro')}
                variant={TAGLINE_VARIANT.compact}
                style={[captionStyle, taglineTextStyle]}
              >
                React Native components in your design. Change the theme, one
                component, or its source code.
              </Typography>
              <BreakpointCase values={STATS_LAYOUT} value="row">
                <Row gap="md" align="center" style={styles.statsRow}>
                  {stats.map((stat, idx) => (
                    <Row gap="md" align="center" key={stat.label}>
                      <Column>
                        <Typography variant="titleMedium">
                          {stat.value}
                        </Typography>
                        <Typography variant="labelSmall" style={captionStyle}>
                          {stat.label}
                        </Typography>
                      </Column>
                      {idx < stats.length - 1 ? (
                        <Typography variant="titleMedium" style={dotStyle}>
                          ·
                        </Typography>
                      ) : null}
                    </Row>
                  ))}
                </Row>
              </BreakpointCase>
              <BreakpointCase values={STATS_LAYOUT} value="grid">
                <Grid columns={2} gap="md" style={styles.statsRow}>
                  {stats.map((stat) => (
                    <Column key={stat.label}>
                      <Typography variant="titleMedium">
                        {stat.value}
                      </Typography>
                      <Typography variant="labelSmall" style={captionStyle}>
                        {stat.label}
                      </Typography>
                    </Column>
                  ))}
                </Grid>
              </BreakpointCase>
              <Link href={SHOWCASE_PATH} asChild>
                <Button variant="text" trailingIcon="arrow-right">
                  Showcase: patterns built from several components
                </Button>
              </Link>
            </Column>
          )}
        </Container>

        <View style={toolbarStyle}>
          <Container width="large" style={styles.toolbarContent}>
            <View style={toolbarRowStyle}>
              <SearchBar
                placeholder={`Search ${totalComponents} components`}
                value={query}
                onChangeText={setQuery}
                autoCapitalize="none"
                autoCorrect={false}
                style={searchStyle}
              />
              <BreakpointCase values={CATEGORY_CONTROL} value="tabs">
                <Tabs
                  variant="secondary"
                  scrollable
                  edgePadding={PADDING.compact}
                  items={categoryItems}
                  value={category ?? ALL_CATEGORIES}
                  onValueChange={selectCategory}
                  accessibilityLabel="Component category"
                  style={styles.tabsBleed}
                />
              </BreakpointCase>
              <BreakpointCase values={CATEGORY_CONTROL} value="group">
                <ButtonGroup
                  variant="connected"
                  selectionMode="single"
                  items={categoryItems}
                  value={category ?? ALL_CATEGORIES}
                  onValueChange={selectCategory}
                  accessibilityLabel="Component category"
                />
              </BreakpointCase>
            </View>
          </Container>
        </View>

        <Container width="large" gap="xl">
          <Typography
            variant="bodySmall"
            style={captionStyle}
            accessibilityLiveRegion="polite"
          >
            {isFiltering
              ? `${resultCount} of ${totalComponents} components`
              : `${totalComponents} components`}
          </Typography>

          {visibleSections.length === 0 ? (
            <Column align="center" gap="sm" style={styles.emptyState}>
              <Icon
                source="magnify-close"
                size={48}
                color={theme.colors.onSurfaceVariant}
              />
              <Typography variant="titleMedium">No components found</Typography>
              <Typography variant="bodySmall" style={captionStyle}>
                {`Nothing matches "${trimmedQuery}"${category ? ` in ${category}` : ''}.`}
              </Typography>
              <Button variant="text" onPress={clearFilters}>
                Clear filters
              </Button>
            </Column>
          ) : null}

          {visibleSections.map((section) => (
            <Column gap="md" key={section.title}>
              <Column gap="xs">
                <Typography
                  variant={SECTION_TITLE_VARIANT.compact}
                  style={sectionTitleStyle}
                >
                  {section.title}
                </Typography>
                <Typography variant="bodySmall" style={captionStyle}>
                  {section.description}
                </Typography>
              </Column>
              <Grid columns={columns} gap="md">
                {section.items.map((item) => (
                  <Card key={item.route} variant="outlined" style={styles.card}>
                    <Box
                      align="center"
                      justify="center"
                      style={previewBoxStyle}
                    >
                      <View
                        style={styles.previewInner}
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                      >
                        <Preview label={item.label} theme={theme} />
                      </View>
                    </Box>
                    <Column px="md" py="sm" gap="xs">
                      <Typography variant="titleMedium">
                        {item.label}
                      </Typography>
                      <Typography
                        variant="bodySmall"
                        style={descriptionStyle}
                        numberOfLines={2}
                      >
                        {item.description}
                      </Typography>
                    </Column>
                    <Link href={item.route} asChild>
                      <Pressable accessibilityRole="link"
                      accessibilityLabel={item.label}
                        style={styles.pressOverlay}
                      />
                    </Link>
                  </Card>
                ))}
              </Grid>
            </Column>
          ))}
        </Container>
      </ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  // No `alignItems: 'center'` here: react-native-web wraps the sticky child in
  // a View of its own, and centering would shrink that wrapper to the
  // toolbar's content. Each block centers itself with `alignSelf` instead.
  scroll: {
    flexGrow: 1,
  },
  toolbarContent: {
    paddingVertical: 12,
  },
  // The tabs show only on a compact screen, so they cover its gutters.
  tabsBleed: {
    marginStart: -PADDING.compact,
    marginEnd: -PADDING.compact,
  },
  hero: {
    paddingVertical: 16,
  },
  statsRow: {
    marginTop: 8,
  },
  card: {
    flex: 1,
    overflow: 'hidden',
  },
  previewInner: {
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    pointerEvents: 'none',
  },
  pressOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  emptyState: {
    paddingVertical: 48,
  },
})

const previewStyles = StyleSheet.create({
  swatch: {
    width: 22,
    height: 16,
    borderRadius: 4,
  },
  fieldWrapper: {
    width: '100%',
    maxWidth: 200,
  },
  sliderWrapper: {
    width: '100%',
    maxWidth: 200,
  },
  appBar: {
    width: '100%',
    maxWidth: 220,
    height: 40,
    borderRadius: 8,
  },
  appBarHandle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    opacity: 0.7,
  },
  appBarTitle: {
    width: '70%',
    height: 6,
    borderRadius: 3,
    opacity: 0.5,
  },
  appBarSpacer: {
    flex: 1,
  },
  bottomAppBarFab: {
    width: 24,
    height: 24,
    borderRadius: 8,
  },
  toolbar: {
    height: 32,
    borderRadius: 16,
  },
  toolbarSelected: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  cardMini: {
    width: '100%',
    maxWidth: 180,
  },
  carouselWrapper: {
    width: '100%',
    maxWidth: 180,
    height: 72,
  },
  carouselLarge: {
    flex: 5,
    borderRadius: 14,
  },
  carouselMedium: {
    flex: 3,
    borderRadius: 14,
  },
  carouselSmall: {
    flex: 1,
    borderRadius: 14,
  },
  listMini: {
    width: '100%',
    maxWidth: 220,
  },
  progressWrapper: {
    width: '100%',
    maxWidth: 180,
  },
  dividerWrapper: {
    width: '100%',
    maxWidth: 180,
  },
  dividerRow: {
    height: 28,
  },
  dividerBlock: {
    flex: 1,
    height: 28,
    borderRadius: 6,
  },
  skeletonWrapper: {
    width: '100%',
    maxWidth: 180,
  },
  dialogWrapper: {
    width: '100%',
    maxWidth: 180,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialogScrim: {
    ...StyleSheet.absoluteFill,
    opacity: 0.32,
    borderRadius: 8,
  },
  dialogSurface: {
    width: '80%',
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  dialogHeadline: {
    width: '70%',
    height: 8,
    borderRadius: 4,
  },
  dialogLine: {
    width: '100%',
    height: 5,
    borderRadius: 3,
    opacity: 0.6,
  },
  dialogAction: {
    alignSelf: 'flex-end',
    width: 34,
    height: 6,
    borderRadius: 3,
  },
  bottomSheetWrapper: {
    width: '100%',
    maxWidth: 180,
    height: 80,
    justifyContent: 'flex-end',
  },
  bottomSheetSurface: {
    width: '100%',
    height: '62%',
    borderTopStartRadius: 12,
    borderTopEndRadius: 12,
    borderBottomStartRadius: 8,
    borderBottomEndRadius: 8,
    paddingHorizontal: 10,
    paddingTop: 6,
    gap: 6,
  },
  bottomSheetHandle: {
    alignSelf: 'center',
    width: 20,
    height: 3,
    borderRadius: 2,
    opacity: 0.6,
  },
  sideSheetWrapper: {
    width: '100%',
    maxWidth: 180,
    height: 80,
    alignItems: 'flex-end',
  },
  sideSheetSurface: {
    width: '55%',
    height: '100%',
    borderTopStartRadius: 10,
    borderBottomStartRadius: 10,
    borderTopEndRadius: 8,
    borderBottomEndRadius: 8,
    padding: 8,
    gap: 6,
  },
  sideSheetHeadline: {
    width: '55%',
    height: 7,
    borderRadius: 4,
  },
  sideSheetClose: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  sideSheetAction: {
    width: 30,
    height: 7,
    borderRadius: 4,
  },
  snackbarWrapper: {
    width: '100%',
    maxWidth: 180,
    height: 80,
    justifyContent: 'flex-end',
  },
  snackbarSurface: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 4,
    paddingHorizontal: 10,
    height: 30,
  },
  snackbarLabel: {
    width: 70,
    height: 6,
    borderRadius: 3,
  },
  snackbarAction: {
    width: 26,
    height: 6,
    borderRadius: 3,
  },
  menuWrapper: {
    width: '100%',
    maxWidth: 180,
    height: 80,
    alignItems: 'flex-end',
    gap: 4,
  },
  menuHandle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    opacity: 0.7,
    marginEnd: 12,
  },
  menuSurface: {
    width: '70%',
    borderRadius: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
    gap: 7,
  },
  menuItemLine: {
    width: '80%',
    height: 5,
    borderRadius: 3,
    opacity: 0.7,
  },
  menuItemLineShort: {
    width: '55%',
    height: 5,
    borderRadius: 3,
    opacity: 0.7,
  },
  menuRule: {
    width: '100%',
    height: 1,
  },
  tabsWrapper: {
    width: '100%',
    maxWidth: 180,
    justifyContent: 'center',
  },
  tabsLabel: {
    width: 34,
    height: 6,
    borderRadius: 3,
  },
  tabsLabelMuted: {
    width: 34,
    height: 6,
    borderRadius: 3,
    opacity: 0.6,
  },
  tabsIndicator: {
    width: 34,
    height: 3,
    borderRadius: 3,
    marginStart: 12,
  },
  tabsDivider: {
    width: '100%',
    height: 1,
  },
  navRailWrapper: {
    width: '100%',
    maxWidth: 180,
    height: 88,
    borderRadius: 12,
    overflow: 'hidden',
  },
  navRail: {
    width: 44,
    height: '100%',
    paddingVertical: 10,
    alignItems: 'center',
  },
  navRailPanel: {
    flex: 1,
    height: '100%',
  },
  navDrawer: {
    width: '100%',
    maxWidth: 180,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  navDrawerActiveRow: {
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 8,
  },
  navDrawerRow: {
    height: 20,
    paddingHorizontal: 8,
  },
  navDrawerLabel: {
    width: 48,
    height: 6,
    borderRadius: 3,
  },
  navDrawerLabelMuted: {
    width: 40,
    height: 6,
    borderRadius: 3,
    opacity: 0.6,
  },
  navBarWrapper: {
    width: '100%',
    maxWidth: 180,
    borderRadius: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
  },
  navBarPill: {
    width: 28,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBarIcon: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  navBarIconMuted: {
    width: 8,
    height: 8,
    borderRadius: 4,
    opacity: 0.6,
    marginVertical: 4,
  },
  navBarLabel: {
    width: 18,
    height: 4,
    borderRadius: 2,
  },
  navBarLabelMuted: {
    width: 18,
    height: 4,
    borderRadius: 2,
    opacity: 0.6,
  },
  tooltipWrapper: {
    width: '100%',
    maxWidth: 180,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  tooltipSurface: {
    width: '60%',
    height: 22,
    borderRadius: 4,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  tooltipLabel: {
    width: '70%',
    height: 5,
    borderRadius: 3,
    opacity: 0.8,
  },
  tooltipAnchor: {
    width: 18,
    height: 18,
    borderRadius: 9,
    opacity: 0.7,
  },
  portalWrapper: {
    width: '100%',
    maxWidth: 180,
    height: 80,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  portalSurface: {
    width: '100%',
    height: 36,
    borderRadius: 8,
    opacity: 0.5,
  },
  portalToast: {
    position: 'absolute',
    bottom: 0,
    width: '70%',
    height: 24,
    borderRadius: 6,
  },
})
