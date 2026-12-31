/**
 * Root Native package versions and the Expo SDK, injected by
 * `docusaurus.config.ts` and read from the workspace at build time. Never
 * hardcode them here — a pin in this file boots every live preview on an old
 * release the moment one ships.
 */
export interface SnackVersions {
  components: string
  core: string
  inertia: string
  sdk: string
}

export type SnackPlatform = 'ios' | 'android' | 'web' | 'mydevice'

interface SnackFile {
  type: 'CODE'
  contents: string
}

/**
 * Snack shows an error for each peer dependency that this list doesn't name,
 * and for each one with a version that the SDK doesn't recommend. An entry with
 * no version gets the one that belongs to the SDK.
 *
 * Two errors stay. `@testing-library/react-native` is an optional peer, but
 * Snack ignores that flag. `react-native-worklets` works without an entry, and
 * an entry only gives a new error for its own peer.
 */
const EXTERNAL_DEPENDENCIES = [
  '@material/material-color-utilities@^0.4.0',
  'react-native-safe-area-context',
  'react-native-reanimated',
  // CircularProgress and LoadingIndicator need this at runtime.
  'react-native-svg',
  '@expo/vector-icons',
  // Only here to prevent the error. The samples load their icons from
  // `@expo/vector-icons`, see `LOCAL_MODULES`.
  '@react-native-vector-icons/material-design-icons@^14.0.0',
]

/**
 * Snack compiles the worklets of a package with the Reanimated 3 plugin, where
 * a worklet closure is an object. The Reanimated 4 runtime reads a closure as
 * an array: it spreads it, reads `length`, and calls `every`. The shim adds
 * those members as hidden properties, so the object still serializes as before.
 * It has to run before the packages load, so `App.tsx` imports it first.
 *
 * Checked on Snack's web preview only.
 */
const WORKLET_SHIM = `// Snack compiles the worklets of a package in an old format. This file makes
// that format work. An app outside Snack doesn't need it.
function iterate() {
  return Object.values(this)[Symbol.iterator]()
}

Object.defineProperty(Function.prototype, '__closure', {
  configurable: true,
  get() {
    return undefined
  },
  set(closure) {
    if (closure && typeof closure === 'object' && !Array.isArray(closure)) {
      const values = Object.values(closure)
      const hidden = {
        length: { value: values.length },
        every: { value: Array.prototype.every },
      }
      values.forEach((value, index) => {
        hidden[index] = { value }
      })
      hidden[Symbol.iterator] = { value: iterate }
      Object.defineProperties(closure, hidden)
    }
    Object.defineProperty(this, '__closure', {
      value: closure,
      writable: true,
      configurable: true,
      enumerable: true,
    })
  },
})
`

interface LocalModule {
  module: string
  file: string
  contents: string
}

/**
 * Snack can't load these modules, so the Snack gets a local file with the same
 * exports in place of each one.
 *
 * The icon files use `@expo/vector-icons`, which is part of the Snack runtime.
 * Snack's bundler makes an empty bundle of each `@react-native-vector-icons`
 * version, so a pin doesn't help.
 */
const LOCAL_MODULES: LocalModule[] = [
  {
    module: '@rootnative/material3/mdi',
    file: 'mdi.js',
    contents: `// Snack can't load '@rootnative/material3/mdi' yet. This file draws the same
// icons. In your app, import mdiResolver from '@rootnative/material3/mdi'.
import { MaterialCommunityIcons } from '@expo/vector-icons'

export function mdiResolver(name, props) {
  return <MaterialCommunityIcons name={name} size={props.size} color={props.color} />
}
`,
  },
  {
    module: '@react-native-vector-icons/material-design-icons',
    file: 'material-design-icons.js',
    contents: `// Snack can't load '@react-native-vector-icons/material-design-icons' yet. This
// file draws the same icons. In your app, import from that package.
export { MaterialCommunityIcons as MaterialDesignIcons } from '@expo/vector-icons'
`,
  },
  {
    module: '@rootnative/inertia/reanimated',
    file: 'inertia-reanimated.js',
    contents: `// Snack can't load '@rootnative/inertia/reanimated' yet. This file has the
// same exports. In your app, import them from '@rootnative/inertia/reanimated'.
export {
  default as Animated,
  Extrapolation,
  cancelAnimation,
  createAnimatedComponent,
  interpolate,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated'
`,
  },
]

/**
 * `@rootnative/material3` only re-exports `@rootnative/components`. Snack makes
 * a bundle of each package, so a Snack imports the package with the code.
 */
const SNACK_PACKAGES: Record<string, string> = {
  '@rootnative/material3': '@rootnative/components',
}

/** Removes the indent a sample has from its place in the MDX file. */
function dedent(code: string): string {
  const lines = code.replace(/^\n+|\s+$/g, '').split('\n')
  const indents = lines
    .filter((line) => line.trim())
    .map((line) => line.length - line.trimStart().length)
  const shared = indents.length ? Math.min(...indents) : 0
  return lines.map((line) => line.slice(shared)).join('\n')
}

function toSnackFiles(source: string): Record<string, SnackFile> {
  let app = source
  const files: Record<string, SnackFile> = {}

  for (const local of LOCAL_MODULES) {
    const quoted = [`'${local.module}'`, `"${local.module}"`]
    if (!quoted.some((text) => app.includes(text))) continue
    const localPath = `'./${local.file.replace(/\.js$/, '')}'`
    for (const text of quoted) app = app.split(text).join(localPath)
    files[local.file] = { type: 'CODE', contents: local.contents }
  }

  for (const [name, target] of Object.entries(SNACK_PACKAGES)) {
    for (const quote of ["'", '"']) {
      app = app.split(quote + name + quote).join(quote + target + quote)
    }
  }

  return {
    'App.tsx': { type: 'CODE', contents: `import './snack-shim'\n${app}` },
    ...files,
    'snack-shim.js': { type: 'CODE', contents: WORKLET_SHIM },
  }
}

export interface SnackUrlOptions {
  code: string
  name: string
  description?: string
  dependencies?: string
  platform?: SnackPlatform
  sdkVersion?: string
  theme: 'light' | 'dark'
  versions: SnackVersions
}

export interface SnackUrls {
  /** The sample as the page shows it, without the Snack-only changes. */
  source: string
  openUrl: string
  embedUrl: string
}

export function buildSnackUrls({
  code,
  name,
  description,
  dependencies,
  platform,
  sdkVersion,
  theme,
  versions,
}: SnackUrlOptions): SnackUrls {
  const source = dedent(code)

  const allDependencies = [
    `@rootnative/components@${versions.components}`,
    `@rootnative/core@${versions.core}`,
    // Required peer of both packages above — Snack resolves from npm and
    // will not pull it in on its own.
    `@rootnative/inertia@${versions.inertia}`,
    ...EXTERNAL_DEPENDENCIES,
    ...(dependencies ? [dependencies] : []),
  ].join(',')

  const baseParams = new URLSearchParams({
    files: JSON.stringify(toSnackFiles(source)),
    name,
    dependencies: allDependencies,
    supportedPlatforms: 'ios,android,web',
    // Without this Snack uses its own default SDK, which can be an older one
    // than the packages support.
    sdkVersion: sdkVersion ?? versions.sdk,
  })
  if (description) baseParams.set('description', description)

  // Web is the default for both links: the worklet shim is checked on web only.
  const openParams = new URLSearchParams(baseParams)
  openParams.set('platform', platform ?? 'web')

  const embedParams = new URLSearchParams(baseParams)
  embedParams.set('platform', platform ?? 'web')
  embedParams.set('preview', 'true')
  embedParams.set('theme', theme)
  embedParams.set('hideQueryParams', 'true')

  return {
    source,
    openUrl: `https://snack.expo.dev/?${openParams.toString()}`,
    embedUrl: `https://snack.expo.dev/embedded?${embedParams.toString()}`,
  }
}
