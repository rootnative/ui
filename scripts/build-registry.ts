/**
 * Registry Build Script
 *
 * Scans packages/components/src/ and packages/utils/src/ to auto-generate
 * all registry JSON files for the Root Native CLI.
 *
 * Usage:
 *   npx tsx scripts/build-registry.ts            # regenerate
 *   npx tsx scripts/build-registry.ts --check    # fail on drift (CI)
 *
 * The `--check` mode exists because the committed registry went stale without
 * anything noticing. 21 of 29 entries were missing
 * `packages/components/src/internal/pointerEvents.ts` from their `files` list:
 * somebody added the import, nobody re-ran this script, and every guard stayed
 * green. `check-inertia-pins.ts` reads these files, but only compares the
 * inertia floor in each one, so the file lists were unguarded. The registry is
 * what `rootnative add` copies into a consumer project, so a stale `files` list
 * hands them a component with a missing import.
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as prettier from 'prettier'
import ts from 'typescript'
import {
  THEME_SPECIFIER,
  transformImports,
  transformUtilImports,
} from '../packages/cli/src/lib/transform'
import { corePeerRange } from './core-peer-range'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const COMPONENTS_SRC = path.join(ROOT, 'packages/components/src')
const REGISTRY_DIR = path.join(ROOT, 'registry')

// Read version from packages/components/package.json
const componentsPkg = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'packages/components/package.json'), 'utf-8'),
)
const VERSION = componentsPkg.version as string

/**
 * The floor the CLI installs for `@rootnative/inertia`, derived from the
 * components peer range rather than repeated as a literal.
 *
 * `~0.0.26` → `>=0.0.26`. A scaffolded project needs an open-ended floor
 * (the upper bound is the library's constraint, not the consumer's), so only the
 * lower comparator is carried over.
 *
 * This used to be a hardcoded `'>=0.0.6'`, which is the exact drift CLAUDE.md
 * warns about for generated surfaces: a version bump gives nobody a reason to
 * open this file, so the floor silently lags. The `llms.txt` generator sat two
 * releases behind for the same reason.
 */
/**
 * The exact range `packages/components` declares for a peer.
 *
 * Unlike `INERTIA_FLOOR` this keeps the **upper** bound, because for the
 * animation runtime the upper bound is the consumer's constraint too. A bare
 * `>=4.0.0` resolves to Reanimated 4.6.0 and worklets 0.12.1 today, and the
 * components peers reject both (`<4.6.0`, `<0.11.0`), so the scaffold would
 * hand the user an ERESOLVE the moment they installed it.
 */
const peerRange = (name: string): string => {
  const range = componentsPkg.peerDependencies?.[name] as string | undefined

  if (!range) {
    throw new Error(
      `packages/components/package.json declares no ${name} peer — ` +
        'the registry cannot derive what the CLI should install.',
    )
  }

  return range
}

const INERTIA_FLOOR = (() => {
  const range = componentsPkg.peerDependencies?.['@rootnative/inertia'] as
    string | undefined

  if (!range) {
    throw new Error(
      'packages/components/package.json declares no @rootnative/inertia peer — ' +
        'the registry cannot derive the floor the CLI should install.',
    )
  }

  const first = range.trim().split(/\s+/)[0] ?? ''

  if (!/^(>=|~)\d+\.\d+\.\d+/.test(first)) {
    throw new Error(
      `Unexpected @rootnative/inertia peer range "${range}" — expected it to ` +
        'start with a "~x.y.z" or ">=x.y.z" comparator.',
    )
  }

  return first.replace(/^~/, '>=')
})()

// Utility value exports mapping (file stem → runtime exports)
const UTIL_EXPORTS: Record<string, string[]> = {
  color: ['alphaColor', 'blendColor'],
  elevation: ['elevationStyle'],
  'focus-visible': ['useFocusVisible', 'isFocusVisible'],
  'pointer-events': ['pointerEvents', 'animatedBoxNone'],
  pressable: ['resolvePressableStyle', 'resolveColorFromStyle'],
  'render-icon': ['renderIcon'],
  rtl: [
    'transformOrigin',
    'selectRTL',
    'isRTLDirection',
    'resolveLogicalKey',
    'resolveLogical',
    'swapsLeftAndRight',
    'webKeepsPhysicalSides',
  ],
  'theme-family': ['createThemeFamily'],
  'warn-once': ['warnOnce'],
}

// Utility type-only exports (emitted as `export type {...}` from the barrel)
const UTIL_TYPE_EXPORTS: Record<string, string[]> = {
  pressable: ['PressableState', 'PressableStyleProp'],
  'render-icon': ['IconSource'],
  rtl: ['LogicalStyleKey'],
  'theme-family': ['ThemeFamilyOptions'],
}

// File extension override — defaults to .ts when omitted.
const UTIL_EXTENSIONS: Record<string, string> = {
  'render-icon': 'tsx',
}

// Utility → npm dependencies
const UTIL_DEPS: Record<string, Record<string, string>> = {
  color: {},
  elevation: {},
  'focus-visible': {},
  'pointer-events': {},
  pressable: {},
  'render-icon': {},
  rtl: {},
  'theme-family': {},
  'warn-once': {},
}

/** The source of a util, from the repo root. */
function utilFile(name: string): string {
  return `packages/utils/src/${name}.${UTIL_EXTENSIONS[name] || 'ts'}`
}

// Map from any util export name (value or type) to util file stem
const EXPORT_TO_UTIL: Record<string, string> = {}
// `@rootnative/utils` names that a component imports and the two maps above
// don't list. The CLI writes the utils barrel from those maps, so an installed
// component that imports such a name doesn't compile.
const unknownUtilImports = new Set<string>()
for (const [util, exports] of Object.entries(UTIL_EXPORTS)) {
  for (const exp of exports) {
    EXPORT_TO_UTIL[exp] = util
  }
}
for (const [util, exports] of Object.entries(UTIL_TYPE_EXPORTS)) {
  for (const exp of exports) {
    EXPORT_TO_UTIL[exp] = util
  }
}

// Directories to skip
// 'internal' holds shared hooks (useStateLayer) that ship as util-style
// files, not as standalone registry components.
// 'test-support' holds helpers the test suite imports. It is not shipped —
// tsup has no entry for it — so scaffolding it at a consumer would be wrong.
// `mdi` is a resolver behind a subpath, not a component. A CLI project that
// wants the MDI default writes the four-line resolver from the docs.
// `theme` and `create-theme` re-export core. A CLI project has core already.
// `dynamic-color` is a hook for the root of the app, not a component.
const SKIP_DIRS = new Set([
  '__tests__',
  'internal',
  'test-support',
  'mdi',
  'theme',
  'create-theme',
  'dynamic-color',
])

interface ComponentEntry {
  name: string
  description: string
  files: string[]
  utils: string[]
  /** The theme file, when a file of the entry or of its utils needs it. */
  theme?: string
  componentDependencies: string[]
  dependencies: Record<string, string>
  optionalDependencies: Record<string, string>
}

/** The packages that an entry lists only when its code imports them. */
const DETECTED_PACKAGES = new Set([
  'react-native-safe-area-context',
  '@react-native-vector-icons/material-design-icons',
  'react-native-svg',
  'react-native-reanimated',
  '@rootnative/inertia',
])

/**
 * The packages that need no detection: every app has the first two, every
 * entry lists core, and the CLI copies the utils.
 */
const GIVEN_PACKAGES = new Set([
  'react',
  'react-native',
  '@rootnative/core',
  '@rootnative/utils',
])

// A package that a shipped file imports and neither list has. The entry
// would not name it, so the installed component fails to resolve it.
const unknownPackages = new Set<string>()

/** Each module specifier of a file. A name in a comment or a string is none. */
function importedModules(content: string): string[] {
  return ts
    .preProcessFile(content, true, true)
    .importedFiles.map((file) => file.fileName)
}

/** `@scope/name/sub` and `name/sub` without the subpath. */
function packageOf(specifier: string): string {
  return specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/')
}

/**
 * The names that a file takes from `@rootnative/utils`, through an `import`
 * or an `export … from`. An `export *` gives none here, and
 * `findUnrewrittenImports` reports it.
 */
function utilNamesIn(content: string): string[] {
  const source = ts.createSourceFile(
    'file.tsx',
    content,
    ts.ScriptTarget.Latest,
  )
  const names: string[] = []
  for (const statement of source.statements) {
    if (!(
      ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)
    ))
      continue
    const from = statement.moduleSpecifier
    if (!from || !ts.isStringLiteral(from)) continue
    if (from.text !== '@rootnative/utils') continue

    const clause = ts.isImportDeclaration(statement)
      ? statement.importClause?.namedBindings
      : statement.exportClause
    if (clause && (ts.isNamedImports(clause) || ts.isNamedExports(clause))) {
      // `X as Y` names the export `X`.
      for (const element of clause.elements)
        names.push((element.propertyName ?? element.name).text)
    } else if (clause) {
      // `* as utils` names no util, so no map entry fits and the run fails.
      names.push('*')
    }
  }
  return names
}

function getComponentDirs(): string[] {
  return fs
    .readdirSync(COMPONENTS_SRC)
    .filter((dir) => {
      if (SKIP_DIRS.has(dir)) return false
      const fullPath = path.join(COMPONENTS_SRC, dir)
      return fs.statSync(fullPath).isDirectory()
    })
    .sort()
}

function getComponentFiles(componentDir: string): string[] {
  const fullDir = path.join(COMPONENTS_SRC, componentDir)
  return fs
    .readdirSync(fullDir)
    .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))
    .map((f) => `packages/components/src/${componentDir}/${f}`)
}

/**
 * Shared modules that live directly under `src/` rather than in `src/internal/`
 * and are pulled in via `../<name>`. Same shipping rule as internal files: the
 * CLI flattens them into the consuming component's directory and rewrites the
 * import, and their own imports count toward that component's deps.
 */
const SHARED_ROOT_MODULES: Record<string, string> = {
  'safe-area': 'safe-area.tsx',
  'elevation-shadow': 'elevation-shadow.ts',
}

/**
 * The `./<name>` that a relative import becomes after the install, or
 * `undefined` for an inter-component import (`../button`), which resolves
 * through `componentDependencies`. Mirrors `packages/cli/src/lib/transform.ts`.
 */
function installedName(specifier: string): string | undefined {
  const name = specifier.startsWith('./')
    ? specifier.slice('./'.length)
    : specifier.startsWith('../internal/')
      ? specifier.slice('../internal/'.length)
      : specifier.slice('../'.length) in SHARED_ROOT_MODULES
        ? specifier.slice('../'.length)
        : undefined
  return name?.replace(/\.tsx?$/, '')
}

/**
 * Each relative import of an entry that the installed component cannot
 * resolve. The CLI writes every file of an entry into one folder, so after
 * the install each relative import must name a file of the same entry.
 *
 * This reads the import statements of the shipped files, not the scan that
 * made the list. The scan once followed only `../internal/<name>`, so
 * `checkbox`, `radio` and `switch` shipped `internal/useHaloLayer.ts` without
 * the `./useStateLayer` it imports, and `--check` stayed green.
 */
function findUnresolvedImports(entry: ComponentEntry): string[] {
  const shipped = new Set(
    entry.files.map((file) => path.basename(file).replace(/\.tsx?$/, '')),
  )
  const unresolved = new Set<string>()
  for (const file of entry.files) {
    const content = fs.readFileSync(path.join(ROOT, file), 'utf-8')
    for (const match of content.matchAll(/from\s+['"](\.\.?\/[^'"]+)['"]/g)) {
      const specifier = match[1] as string
      const name = installedName(specifier)
      if (name !== undefined && !shipped.has(name)) {
        unresolved.add(
          `${path.basename(file)} imports ${specifier}, which the entry does not ship`,
        )
      }
    }
  }
  return Array.from(unresolved)
}

/**
 * Each import that the CLI leaves as it is in the monorepo. The CLI rewrites
 * `@rootnative/utils`, `../internal/` and `../<component>` when it copies a
 * file, by a pattern that matches named forms only: `export * from` stays,
 * and the installed component doesn't compile. This runs the function of the
 * CLI itself, so the two can't drift.
 */
function findUnrewrittenImports(entry: ComponentEntry): string[] {
  const problems: string[] = []
  const check = (file: string, installed: string) => {
    for (const specifier of importedModules(installed)) {
      if (
        specifier === '@rootnative/utils' ||
        specifier === THEME_SPECIFIER ||
        specifier.startsWith('../')
      ) {
        problems.push(
          `${path.basename(file)} still imports ${specifier} after the install`,
        )
      }
    }
  }
  for (const file of entry.files) {
    const installed = transformImports(
      fs.readFileSync(path.join(ROOT, file), 'utf-8'),
      {
        config: {
          aliases: { components: '@/components/ui', lib: '@/lib' },
          registryUrl: '',
          registryVersion: '',
        },
        componentName: entry.name,
        installedComponents: [entry.name, ...entry.componentDependencies],
        themeFile: entry.theme,
      },
    )
    check(file, installed)
  }
  for (const name of entry.utils) {
    const file = utilFile(name)
    const source = fs.readFileSync(path.join(ROOT, file), 'utf-8')
    check(file, transformUtilImports(source, entry.theme))
  }
  return problems
}

function analyzeImports(componentDir: string): {
  utils: Set<string>
  componentDeps: Set<string>
  externalDeps: Set<string>
  internalFiles: Set<string>
  sharedRootFiles: Set<string>
  usesTheme: boolean
} {
  const fullDir = path.join(COMPONENTS_SRC, componentDir)
  const files = fs
    .readdirSync(fullDir)
    .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))

  const utils = new Set<string>()
  const componentDeps = new Set<string>()
  const externalDeps = new Set<string>()
  // Shared files under src/internal/ pulled in via `../internal/<name>`
  // imports. They ship inside each consuming component's registry entry (the
  // CLI flattens them into the component's directory and rewrites the
  // import), and their own imports count toward the component's deps.
  const internalFiles = new Set<string>()
  const sharedRootFiles = new Set<string>()
  const pendingInternal: string[] = []
  const pendingShared: string[] = []

  // An internal file reaches a sibling with `./<name>`. The CLI flattens both
  // into the component folder, so the sibling ships the same as a
  // `../internal/<name>` import.
  const collectSharedImports = (content: string, fromInternal: boolean) => {
    const internalImports = [
      ...content.matchAll(/from\s+['"]\.\.\/internal\/([^'"]+)['"]/g),
      ...(fromInternal ? content.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g) : []),
    ]
    for (const match of internalImports) {
      const name = match[1]
      if (!name) continue
      const fileName = ['.ts', '.tsx'].some((ext) => name.endsWith(ext))
        ? name
        : fs.existsSync(path.join(COMPONENTS_SRC, 'internal', `${name}.tsx`))
          ? `${name}.tsx`
          : `${name}.ts`
      if (!internalFiles.has(fileName)) {
        internalFiles.add(fileName)
        pendingInternal.push(fileName)
      }
    }

    const rootImports = content.matchAll(/from\s+['"]\.\.\/([^/'"]+)['"]/g)
    for (const match of rootImports) {
      const moduleName = match[1]
      if (!moduleName) continue
      const fileName = SHARED_ROOT_MODULES[moduleName]
      if (!fileName || sharedRootFiles.has(fileName)) continue
      sharedRootFiles.add(fileName)
      pendingShared.push(fileName)
    }
  }

  // Code the component (or an internal file it pulls in) imports directly.
  const ownContents: string[] = []
  // Shared root modules, tracked apart because they can soften a dependency:
  // `safe-area.tsx` require()s its package in a try/catch and degrades, so a
  // component that only reaches the package through it does not require it.
  const sharedContents: string[] = []

  for (const file of files) {
    ownContents.push(fs.readFileSync(path.join(fullDir, file), 'utf-8'))
  }
  for (const content of ownContents.slice()) {
    collectSharedImports(content, false)
  }
  while (pendingInternal.length > 0 || pendingShared.length > 0) {
    const internalName = pendingInternal.pop()
    if (internalName !== undefined) {
      const content = fs.readFileSync(
        path.join(COMPONENTS_SRC, 'internal', internalName),
        'utf-8',
      )
      ownContents.push(content)
      collectSharedImports(content, true)
      continue
    }

    const sharedName = pendingShared.pop() as string
    const content = fs.readFileSync(
      path.join(COMPONENTS_SRC, sharedName),
      'utf-8',
    )
    sharedContents.push(content)
    collectSharedImports(content, false)
  }

  const contents = [...ownContents, ...sharedContents]

  let usesTheme = false

  const collectPackages = (content: string, file: string) => {
    for (const specifier of importedModules(content)) {
      if (specifier.startsWith('.')) continue
      if (specifier === THEME_SPECIFIER) usesTheme = true
      const name = packageOf(specifier)
      if (DETECTED_PACKAGES.has(name)) externalDeps.add(name)
      else if (!GIVEN_PACKAGES.has(name)) {
        unknownPackages.add(`${file}: \`${name}\``)
      }
    }
  }

  for (const content of contents) {
    for (const name of utilNamesIn(content)) {
      const utilFile = EXPORT_TO_UTIL[name]
      if (utilFile) {
        utils.add(utilFile)
      } else {
        unknownUtilImports.add(`${componentDir}: \`${name}\``)
      }
    }

    // Check for inter-component imports (../<component-name>)
    const componentImports = content.matchAll(
      /from\s+['"]\.\.\/([^/'"]+)(?:\/[^'"]*)?['"]/g,
    )
    for (const match of componentImports) {
      const dep = match[1]
      if (!dep) continue
      // Only count as dep if it's a known component directory
      const depDir = path.join(COMPONENTS_SRC, dep)
      if (
        fs.existsSync(depDir) &&
        fs.statSync(depDir).isDirectory() &&
        !SKIP_DIRS.has(dep)
      ) {
        componentDeps.add(dep)
      }
    }

    collectPackages(content, componentDir)
  }

  // A util can import a sibling util (`./color`). `rootnative add` copies only
  // the utils that an entry lists, so the entry must list the sibling too.
  const pendingUtils = Array.from(utils)
  while (pendingUtils.length > 0) {
    const name = pendingUtils.pop() as string
    const content = fs.readFileSync(path.join(ROOT, utilFile(name)), 'utf-8')
    for (const match of content.matchAll(/from\s+['"]\.\/([^/'"]+)['"]/g)) {
      const sibling = match[1]
      if (sibling && sibling in UTIL_EXPORTS && !utils.has(sibling)) {
        utils.add(sibling)
        pendingUtils.push(sibling)
      }
    }
    // On the component, not in `utils.json`: the CLI prints the packages of a
    // util as optional and doesn't install them.
    collectPackages(content, `utils/${name}`)
  }

  return {
    utils,
    componentDeps,
    externalDeps,
    internalFiles,
    sharedRootFiles,
    usesTheme,
  }
}

function buildComponentEntry(componentDir: string): ComponentEntry {
  const {
    utils,
    componentDeps,
    externalDeps,
    internalFiles,
    sharedRootFiles,
    usesTheme,
  } = analyzeImports(componentDir)
  const files = [
    ...getComponentFiles(componentDir),
    ...Array.from(internalFiles)
      .sort()
      .map((f) => `packages/components/src/internal/${f}`),
    ...Array.from(sharedRootFiles)
      .sort()
      .map((f) => `packages/components/src/${f}`),
  ]

  const dependencies: Record<string, string> = {
    '@rootnative/core': corePeerRange(VERSION),
  }
  // Empty today, and kept in the schema on purpose: an installed CLI reads this
  // field, so dropping it would break older clients. Nothing a scaffolded
  // component imports is optional any more — the two peers components still
  // marks optional (Reanimated, worklets) are required for the generated code
  // to run, so they go in `dependencies` below.
  const optionalDependencies: Record<string, string> = {}

  // Always required, however it is reached. The shared `safe-area` module used
  // to require() this in a try/catch and fall back to a plain View, which made
  // it optional when reached indirectly. That lazy require did not survive tsup
  // `splitting: true`, so the import is static now and Metro fails without the
  // package — see the comment in packages/components/src/safe-area.tsx.
  if (externalDeps.has('react-native-safe-area-context')) {
    dependencies['react-native-safe-area-context'] = peerRange(
      'react-native-safe-area-context',
    )
  }

  // Only `mdi` imports the icon package, and the registry skips it, so no
  // component reaches this branch today. It stays as a guard.
  if (externalDeps.has('@react-native-vector-icons/material-design-icons')) {
    dependencies['@react-native-vector-icons/material-design-icons'] =
      peerRange('@react-native-vector-icons/material-design-icons')
  }

  if (externalDeps.has('react-native-svg')) {
    dependencies['react-native-svg'] = peerRange('react-native-svg')
  }

  if (externalDeps.has('react-native-reanimated')) {
    dependencies['react-native-reanimated'] = peerRange(
      'react-native-reanimated',
    )
    // Reanimated 4 runs on react-native-worklets (its own peer dep) and needs
    // the react-native-worklets/plugin Babel plugin. Pull it in alongside so
    // consumers don't hit a Metro/worklet error.
    dependencies['react-native-worklets'] = peerRange('react-native-worklets')
  }

  if (externalDeps.has('@rootnative/inertia')) {
    dependencies['@rootnative/inertia'] = INERTIA_FLOOR
    // Inertia is a thin wrapper over Reanimated 4 — its peers must be present
    // for the scaffolded component to run, even when the component itself no
    // longer imports Reanimated directly.
    dependencies['react-native-reanimated'] = peerRange(
      'react-native-reanimated',
    )
    dependencies['react-native-worklets'] = peerRange('react-native-worklets')
  }

  return {
    name: componentDir,
    description: '', // Fill in manually or from docs
    files,
    utils: Array.from(utils).sort(),
    ...(usesTheme && { theme: THEME_FILE }),
    componentDependencies: Array.from(componentDeps).sort(),
    dependencies,
    optionalDependencies,
  }
}

interface UtilRegistryEntry {
  file: string
  exports: string[]
  typeExports?: string[]
  dependencies: Record<string, string>
}

function buildUtilsRegistry(): Record<string, UtilRegistryEntry> {
  const registry: Record<string, UtilRegistryEntry> = {}

  for (const [name, exports] of Object.entries(UTIL_EXPORTS)) {
    const entry: UtilRegistryEntry = {
      file: utilFile(name),
      exports,
      dependencies: UTIL_DEPS[name] || {},
    }
    const typeExports = UTIL_TYPE_EXPORTS[name]
    if (typeExports && typeExports.length > 0) {
      entry.typeExports = typeExports
    }
    registry[name] = entry
  }

  return registry
}

/** The MD3 theme that the CLI copies into the `lib/` of a project, one time. */
const THEME_FILE = 'registry/rootnative-theme.ts'
const THEME_SRC = 'packages/core/src/theme'

/** In the order that the copied file declares them. */
const THEME_MODULES = [
  'types',
  'topAppBar',
  'applyRoundness',
  'typography',
  'light',
  'dark',
]

/** No design system owns these types, so they stay in the root of core. */
const CORE_TYPES = new Set(['BaseTheme', 'FontWeight', 'TypographyToken'])

/** `ThemeProvider` calls it, so a project has no use for a copy. */
const NOT_COPIED = new Set(['motionTransitions'])

const THEME_HEADER = `// The Material Design 3 theme of this project. The Root Native CLI wrote this
// file one time. It's yours: no CLI command changes it, so edit the values as
// you like. The copied components read the token names, so keep those.
`

function parseSource(file: string): ts.SourceFile {
  const content = fs.readFileSync(path.join(ROOT, file), 'utf-8')
  return ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true)
}

/** The names that `@rootnative/core/material` exports. */
function materialNames(): string[] {
  return parseSource('packages/core/src/material/index.ts').statements.flatMap(
    (statement) =>
      ts.isExportDeclaration(statement) &&
      statement.exportClause &&
      ts.isNamedExports(statement.exportClause)
        ? statement.exportClause.elements.map((element) => element.name.text)
        : [],
  )
}

function declaredName(statement: ts.Statement): string | undefined {
  if (ts.isVariableStatement(statement)) {
    const name = statement.declarationList.declarations[0]?.name
    return name && ts.isIdentifier(name) ? name.text : undefined
  }
  if (
    ts.isInterfaceDeclaration(statement) ||
    ts.isTypeAliasDeclaration(statement) ||
    ts.isFunctionDeclaration(statement)
  )
    return statement.name?.text
  return undefined
}

/**
 * Joins the theme modules of core into one file with no import between them.
 * It takes the source text of core, so the copied values can't drift.
 */
function buildThemeFile(): string {
  const exported = new Set(
    materialNames().filter((name) => !NOT_COPIED.has(name)),
  )
  const missing = new Set(exported)
  const coreTypes = new Set<string>()
  const parts: string[] = []

  for (const module of THEME_MODULES) {
    const file = `${THEME_SRC}/${module}.ts`
    for (const statement of parseSource(file).statements) {
      if (ts.isImportDeclaration(statement)) {
        const from = (statement.moduleSpecifier as ts.StringLiteral).text
        if (THEME_MODULES.includes(from.replace(/^\.\//, ''))) continue
        throw new Error(
          `${file} imports ${from}, and ${THEME_FILE} can't. Add the module ` +
            'to THEME_MODULES, or remove the import.',
        )
      }

      const name = declaredName(statement)
      if (!name) {
        throw new Error(
          `${file} has a statement that ${THEME_FILE} can't take: ` +
            statement.getText().slice(0, 60),
        )
      }
      if (CORE_TYPES.has(name)) continue

      const collectCoreTypes = (node: ts.Node): void => {
        if (ts.isIdentifier(node) && CORE_TYPES.has(node.text))
          coreTypes.add(node.text)
        ts.forEachChild(node, collectCoreTypes)
      }
      collectCoreTypes(statement)

      missing.delete(name)
      const comments = statement
        .getFullText()
        .slice(0, statement.getLeadingTriviaWidth())
      const code = statement.getText()
      parts.push(
        comments.trimStart() +
          (exported.has(name) ? code : code.replace(/^export /, '')),
      )
    }
  }

  if (missing.size > 0) {
    throw new Error(
      `No module in THEME_MODULES declares ${Array.from(missing).join(', ')}.`,
    )
  }

  const names = Array.from(coreTypes).sort().join(', ')
  return [
    THEME_HEADER + `import type { ${names} } from '@rootnative/core'`,
    ...parts,
  ].join('\n\n')
}

// --- Main ---

const CHECK = process.argv.includes('--check')

console.log(CHECK ? 'Checking registry...\n' : 'Building registry...\n')

const componentDirs = getComponentDirs()
console.log(
  `Found ${componentDirs.length} components: ${componentDirs.join(', ')}\n`,
)

// Load existing descriptions from current registry files
const descriptions: Record<string, string> = {}
const existingRegistryDir = path.join(REGISTRY_DIR, 'components')
if (fs.existsSync(existingRegistryDir)) {
  for (const file of fs.readdirSync(existingRegistryDir)) {
    if (file.endsWith('.json')) {
      const data = JSON.parse(
        fs.readFileSync(path.join(existingRegistryDir, file), 'utf-8'),
      )
      if (data.name && data.description) {
        descriptions[data.name] = data.description
      }
    }
  }
}

// Collect every generated file before touching the disk, so both modes consume
// one result. Formatting used to happen *after* the write, by shelling out to
// `npx prettier --write registry/`, which made the generated bytes and the
// committed bytes two different artefacts — there was nothing a drift check
// could have compared. Prettier now runs on the content in memory instead.
const outputs = new Map<string, string>()

const componentEntries: ComponentEntry[] = []
const unresolvedImports: string[] = []
const unrewrittenImports: string[] = []

for (const dir of componentDirs) {
  const entry = buildComponentEntry(dir)
  for (const problem of findUnresolvedImports(entry)) {
    unresolvedImports.push(`registry/components/${dir}.json: ${problem}`)
  }
  for (const problem of findUnrewrittenImports(entry)) {
    unrewrittenImports.push(`${dir}: ${problem}`)
  }
  // Preserve existing description
  if (descriptions[dir]) {
    entry.description = descriptions[dir]
  }
  componentEntries.push(entry)

  outputs.set(
    `registry/components/${dir}.json`,
    JSON.stringify(entry, null, 2) + '\n',
  )
}

// Build index (with descriptions for fast list command)
const indexData = {
  version: VERSION,
  components: componentEntries.map((e) => ({
    name: e.name,
    description: e.description,
  })),
}
outputs.set('registry/index.json', JSON.stringify(indexData, null, 2) + '\n')

// Build utils registry
outputs.set(
  'registry/utils.json',
  JSON.stringify(buildUtilsRegistry(), null, 2) + '\n',
)

outputs.set(THEME_FILE, buildThemeFile())

/**
 * An entry on disk that this run did not generate. A renamed or deleted
 * component leaves its file behind, and the CLI would keep serving it.
 */
function findOrphans(generated: Map<string, string>): string[] {
  const dir = path.join(REGISTRY_DIR, 'components')
  if (!fs.existsSync(dir)) return []

  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => `registry/components/${f}`)
    .filter((rel) => !generated.has(rel))
}

async function main(): Promise<void> {
  if (unknownUtilImports.size > 0) {
    console.error(
      '\nComponents that import a @rootnative/utils name with no map\n',
    )
    for (const problem of unknownUtilImports)
      console.error(`  \u2717 ${problem}`)
    console.error(
      '\nAdd the name to UTIL_EXPORTS or UTIL_TYPE_EXPORTS. The CLI writes ' +
        'the utils barrel from those maps, so an installed component that ' +
        'imports the name does not compile.\n',
    )
    process.exit(1)
  }

  if (unresolvedImports.length > 0) {
    console.error(
      '\nRegistry entries with an import the install cannot resolve\n',
    )
    for (const problem of unresolvedImports)
      console.error(`  \u2717 ${problem}`)
    console.error(
      '\n`rootnative add` copies only the files of an entry into the ' +
        'component folder. Make `collectSharedImports` ship the imported ' +
        'file.\n',
    )
    process.exit(1)
  }

  if (unrewrittenImports.length > 0) {
    console.error('\nImports that the CLI does not rewrite\n')
    for (const problem of unrewrittenImports)
      console.error(`  \u2717 ${problem}`)
    console.error(
      '\nThe path exists only in this repo, so the installed component does ' +
        'not compile. Name each import and each re-export: write ' +
        "`export { a } from '…'`, not `export * from '…'`.\n",
    )
    process.exit(1)
  }

  if (unknownPackages.size > 0) {
    console.error('\nPackages that the registry does not know\n')
    for (const problem of unknownPackages) console.error(`  \u2717 ${problem}`)
    console.error(
      '\nThe CLI installs only the packages that an entry names. Add the ' +
        'package to DETECTED_PACKAGES, and its range to ' +
        '`buildComponentEntry`.\n',
    )
    process.exit(1)
  }

  // Resolve the repo's Prettier config against a file that lives where the
  // output does, so `.prettierrc` and any `registry/` override both apply.
  const config = await prettier.resolveConfig(
    path.join(REGISTRY_DIR, 'index.json'),
  )

  const formatted = new Map<string, string>()
  for (const [rel, raw] of outputs) {
    formatted.set(
      rel,
      await prettier.format(raw, {
        ...config,
        parser: rel.endsWith('.ts') ? 'typescript' : 'json',
      }),
    )
  }

  const orphans = findOrphans(formatted)

  if (CHECK) {
    const drift: string[] = []

    for (const [rel, content] of formatted) {
      const abs = path.join(ROOT, rel)
      if (!fs.existsSync(abs)) {
        drift.push(`${rel}: missing — never generated`)
      } else if (fs.readFileSync(abs, 'utf-8') !== content) {
        drift.push(`${rel}: stale — does not match the source it describes`)
      }
    }

    for (const rel of orphans) {
      drift.push(`${rel}: orphaned — no component source generates it`)
    }

    if (drift.length > 0) {
      console.error('\nRegistry drift\n')
      for (const d of drift) console.error(`  \u2717 ${d}`)
      console.error(
        `\n${drift.length} file(s) out of date. Run ` +
          '`npx tsx scripts/build-registry.ts` and commit the result.\n' +
          'The registry is what `rootnative add` copies into a consumer ' +
          'project, so a stale `files` list hands them a component with a ' +
          'missing import.\n',
      )
      process.exit(1)
    }

    console.log(
      `Registry matches the source it describes (${componentDirs.length} components).`,
    )
    return
  }

  fs.mkdirSync(path.join(REGISTRY_DIR, 'components'), { recursive: true })

  for (const [rel, content] of formatted) {
    fs.writeFileSync(path.join(ROOT, rel), content)
    console.log(`Wrote ${rel}`)
  }

  for (const rel of orphans) {
    console.log(
      `Note: ${rel} has no component source — delete it if the component is gone.`,
    )
  }

  console.log(
    `\nRegistry build complete. ${componentDirs.length} components registered.`,
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
