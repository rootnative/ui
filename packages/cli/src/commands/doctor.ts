import path from 'node:path'
import chalk from 'chalk'
import fs from 'fs-extra'
import semver from 'semver'
import { configExists, readConfig, resolveAliasPath } from '../lib/config'
import { getInstalledPackage, getProjectDeps } from '../lib/core-version'
import {
  detectProject,
  getInstallCommand,
  getPeerInstallCommand,
} from '../lib/detector'
import { fixImports, themeRegistration } from '../lib/fix-imports'
import type { HomeOf } from '../lib/fix-imports'
import {
  fitsRange,
  INERTIA,
  inertiaInstallSpecs,
  inertiaRangeOf,
  isNewerThanRange,
} from '../lib/inertia'
import { logger } from '../lib/logger'
import { CORE, findOldImports, OLD_COMPONENT_PACKAGE } from '../lib/old-imports'
import type {
  DefaultThemeUse,
  ImportPlace,
  OldImport,
} from '../lib/old-imports'
import {
  findVersionMismatch,
  sameLineSpec,
  UPGRADE_GUIDE,
} from '../lib/package-versions'
import { stripJsonComments } from '../lib/tsconfig-paths'
import type { ProjectInfo, RootNativeConfig } from '../lib/types'
import { getCliVersion } from '../lib/version'

type Status = 'pass' | 'warn' | 'fail' | 'info'

function logCheck(status: Status, message: string): void {
  const icon =
    status === 'pass'
      ? chalk.green('[pass]')
      : status === 'warn'
        ? chalk.yellow('[warn]')
        : status === 'info'
          ? chalk.cyan('[info]')
          : chalk.red('[fail]')

  console.log(`  ${icon} ${message}`)
}

/**
 * The packages with the components. `@rootnative/components` re-exports the
 * other one.
 */
const COMPONENT_PACKAGES = [
  '@rootnative/material3',
  OLD_COMPONENT_PACKAGE,
] as const

/**
 * Peers that the root entry of a component package loads, so an import of
 * any component from it fails to resolve without them. The bundler reports a
 * missing one against an Expo-internal path, which names neither Root Native
 * nor the fix, so a new user has nothing to go on.
 */
const ROOT_ENTRY_PEERS = [
  'react-native-svg',
  'react-native-safe-area-context',
] as const

/** The source of every component that `add` copied, as one text. */
async function readCopiedSource(componentsDir: string): Promise<string> {
  if (!(await fs.pathExists(componentsDir))) return ''

  const sources: string[] = []
  for (const component of await fs.readdir(componentsDir)) {
    const dir = path.join(componentsDir, component)
    if (!(await fs.stat(dir)).isDirectory()) continue
    for (const file of await fs.readdir(dir)) {
      if (!/\.tsx?$/.test(file)) continue
      sources.push(await fs.readFile(path.join(dir, file), 'utf-8'))
    }
  }
  return sources.join('\n')
}

const THEME_MODULE = 'rootnative-theme'

/**
 * True when a copy still has the theme import of our own source. A CLI from
 * before 0.3.0 doesn't rewrite it.
 */
async function hasUnresolvedTheme(
  config: RootNativeConfig,
  cwd: string,
  copiedSource: string,
): Promise<boolean> {
  if (!copiedSource.includes("from '../theme'")) return false
  const theme = path.join(
    resolveAliasPath(config.aliases.components, cwd),
    'theme',
  )
  const own = await Promise.all(
    [theme, `${theme}.ts`, `${theme}.tsx`].map((file) => fs.pathExists(file)),
  )
  return !own.includes(true)
}

/** The files that `add` wrote: each component folder, and each listed util. */
async function copiedFileTest(
  config: RootNativeConfig,
  cwd: string,
): Promise<(file: string) => boolean> {
  const componentsDir = resolveAliasPath(config.aliases.components, cwd)
  const libDir = resolveAliasPath(config.aliases.lib, cwd)
  const barrel = path.join(libDir, 'rootnative-utils.ts')
  const utils = new Set(
    (await fs.pathExists(barrel))
      ? [
          ...(await fs.readFile(barrel, 'utf-8')).matchAll(
            /from '\.\/([^']+)'/g,
          ),
        ].map((match) => match[1])
      : [],
  )

  return (file) => {
    const full = path.resolve(cwd, file)
    if (full.startsWith(componentsDir + path.sep)) return true
    return path.dirname(full) === libDir && utils.has(path.parse(full).name)
  }
}

/**
 * Prints a command one time in a run. More than one check can need the same
 * install, and a command under each of them reads as more than one step.
 */
function printRun(printed: Set<string>, command: string): void {
  if (printed.has(command)) return
  printed.add(command)
  console.log(`         Run: ${chalk.bold(command)}`)
}

function printGuide(): void {
  console.log(`         Guide: ${chalk.bold(UPGRADE_GUIDE)}`)
}

/**
 * The size of the work: the lines that the checks above list, with each line
 * one time. The lines of a copied file aren't in it, because a command updates
 * those.
 */
function printTotal(
  places: ImportPlace[],
  oldNames: OldNames,
  hasUntypedCalls: boolean,
): void {
  const lines = new Set(places.map(({ file, line }) => `${file}:${line}`))
  if (lines.size === 0) return
  const files = new Set(places.map(({ file }) => file))
  const when =
    oldNames === 'preview'
      ? 'to change after the update to 0.3.0'
      : 'from the lists above'
  // Without this, the count of the calls above reads as a part of the total.
  const calls = hasUntypedCalls
    ? ". The `useTheme()` calls aren't in it: one file covers them"
    : ''
  logCheck(
    'info',
    `In total: ${lines.size} line(s) in ${files.size} file(s), ${when}${calls}`,
  )
}

/**
 * What the installed core does with the MD3 names: 0.2.4 deprecates them, and
 * 0.3.0 doesn't have them. An older core has only the old names, so the lists
 * are a preview of the work, and the new imports don't work there yet.
 */
type OldNames = 'preview' | 'deprecated' | 'removed'

function oldNamesOf(core: {
  version: string
  exports?: Record<string, unknown>
}): OldNames {
  // `-0` admits a prerelease of 0.3.0 too.
  if (semver.gte(core.version, '0.3.0-0')) return 'removed'
  // The release that deprecates the names is the one that adds this entry.
  return core.exports?.['./material'] ? 'deprecated' : 'preview'
}

/** A preview is never a problem of the project as it is. */
const statusOf = (oldNames: OldNames, removed: Status): Status =>
  oldNames === 'removed' ? removed : oldNames === 'preview' ? 'info' : 'warn'

const LATER: Record<Exclude<OldNames, 'removed'>, string> = {
  preview: '`0.3.0`',
  deprecated: 'A later release',
}

/** Everything that the lines about the old names need. */
interface OldNamesContext {
  cwd: string
  config: RootNativeConfig | null
  project: ProjectInfo
  oldNames: OldNames
  coreVersion: string
  /** The commands that this run printed. */
  printed: Set<string>
}

/**
 * The command that installs our own packages in the line of the installed
 * core. A bare name installs the newest version, which can need another core.
 */
function installForCore(
  names: string[],
  { project, coreVersion }: OldNamesContext,
): string {
  return getInstallCommand(
    project.packageManager,
    names.map((name) => sameLineSpec(name, coreVersion)),
  )
}

/**
 * Fails when the packages that release together don't fit each other.
 * Returns the number of issues.
 */
function checkPackageVersions(
  cwd: string,
  project: ProjectInfo,
  printed: Set<string>,
): number {
  const mismatch = findVersionMismatch(cwd)
  if (!mismatch) return 0

  logCheck('fail', "The Root Native UI packages don't fit each other:")
  for (const problem of mismatch.problems) console.log(`         ${problem}`)
  printRun(printed, getInstallCommand(project.packageManager, mismatch.install))
  if (mismatch.crossesUpgrade) printGuide()
  return 1
}

/**
 * Moves the registry pin to the installed core, then updates each copy. With
 * `update --all`, a project that still pins an older registry gets the same old
 * source again.
 */
const REFRESH_COPIES = 'npx rootnative upgrade --all'

/**
 * Names each import that core 0.3.0 breaks, with the import that replaces it in
 * this project. The runtime warning names only `@rootnative/material3`, and a
 * project that copies components can take the themes from its own file.
 *
 * Returns the number of issues. An old name from core is one only when the
 * installed core doesn't have it.
 */
async function checkOldImports(context: OldNamesContext): Promise<number> {
  const { cwd, config, oldNames } = context
  const isRemoved = oldNames === 'removed'
  const {
    imports: found,
    defaults,
    themeReaders,
    componentImports,
  } = await findOldImports(cwd)
  const brokenPackage = (await checkComponentImports(componentImports, context))
    ? 1
    : 0
  const isCopied = config ? await copiedFileTest(config, cwd) : () => false
  noteComponentImports(
    componentImports.filter(({ file }) => !isCopied(file)),
    context,
  )
  const readsTheme = themeReaders.some((file) => !isCopied(file))
  // The components have a default theme of their own. So a provider with no
  // theme matters only to an app that reads the theme itself.
  const ownDefaults = defaults.filter(
    ({ file, kind }) => !isCopied(file) && (kind === 'type' || readsTheme),
  )
  // One registration file gives the calls with no type their type, so they
  // aren't lines to change.
  const total = (own: ImportPlace[]) =>
    printTotal(
      [
        ...(brokenPackage ? componentImports : []),
        ...own,
        ...ownDefaults.filter(({ kind }) => kind === 'provider'),
      ],
      oldNames,
      ownDefaults.some(({ kind }) => kind === 'type'),
    )
  if (found.length === 0) {
    logCheck(
      'pass',
      isRemoved
        ? 'No import of a removed name'
        : oldNames === 'preview'
          ? 'No import of a name that 0.3.0 moves'
          : 'No deprecated import',
    )
    await checkDefaultTheme(ownDefaults, context)
    total([])
    if (brokenPackage) printGuide()
    return brokenPackage
  }

  const copied = new Set(
    found.map(({ file }) => file).filter((file) => isCopied(file)),
  )
  if (copied.size > 0) {
    logCheck(
      statusOf(oldNames, 'fail'),
      `${copied.size} copied file(s) import the MD3 theme from @rootnative/core. ` +
        (isRemoved
          ? 'Your version of core has no MD3 theme.'
          : `${LATER[oldNames]} removes it there.`),
    )
    // The registry of an older line has no theme file to move them to.
    if (oldNames !== 'preview')
      console.log(
        `         Run: ${chalk.bold(REFRESH_COPIES)} to move them to the theme file of this project`,
      )
  }

  const own = found.filter(({ file }) => !copied.has(file))
  if (own.length > 0) await listOldImports(own, context)
  await checkDefaultTheme(ownDefaults, context)
  total(own)
  printGuide()
  if (!isRemoved) return brokenPackage
  return brokenPackage + (copied.size > 0 ? 1 : 0) + (own.length > 0 ? 1 : 0)
}

/**
 * Names each import from the old package of the components, when the project
 * doesn't have that package any more. With the package, such an import works.
 *
 * Returns true when it found one.
 */
async function checkComponentImports(
  imports: ImportPlace[],
  context: OldNamesContext,
): Promise<boolean> {
  const { cwd } = context
  const deps = getProjectDeps(cwd)
  if (
    imports.length === 0 ||
    OLD_COMPONENT_PACKAGE in deps ||
    getInstalledPackage(cwd, OLD_COMPONENT_PACKAGE)
  )
    return false

  const files = filesWithLines(imports)
  logCheck(
    'fail',
    `${files.length} file(s) import from ${OLD_COMPONENT_PACKAGE}, and this project doesn't have that package:`,
  )
  for (const line of files) console.log(`         ${line}`)
  console.log(
    `         Replace ${chalk.bold(`'${OLD_COMPONENT_PACKAGE}'`)} with ${chalk.bold("'@rootnative/material3'")} in each import. Each subpath keeps its name`,
  )
  if (!('@rootnative/material3' in deps))
    printRun(
      context.printed,
      installForCore(['@rootnative/material3'], context),
    )
  return true
}

/**
 * Says that the imports from the old package of the components still work, and
 * how to remove that package. From 0.3.0 it only re-exports the other one, and
 * nothing else in a run of `doctor` says so.
 */
function noteComponentImports(
  imports: ImportPlace[],
  { cwd, oldNames }: OldNamesContext,
): void {
  const has = (name: string) =>
    name in getProjectDeps(cwd) || Boolean(getInstalledPackage(cwd, name))
  if (
    oldNames !== 'removed' ||
    imports.length === 0 ||
    !has(OLD_COMPONENT_PACKAGE) ||
    !has('@rootnative/material3')
  )
    return

  const files = new Set(imports.map(({ file }) => file)).size
  logCheck(
    'info',
    `${imports.length} import(s) in ${files} file(s) come from ${OLD_COMPONENT_PACKAGE}. They work: that package re-exports @rootnative/material3`,
  )
  console.log(
    `         To remove it: uninstall ${chalk.bold(OLD_COMPONENT_PACKAGE)}, then run ${chalk.bold(`npx rootnative@${getCliVersion()} doctor --fix`)}`,
  )
}

/** One line for each file, such as `src/App.tsx:4, 9`. */
function filesWithLines(uses: ImportPlace[]): string[] {
  const lines = new Map<string, number[]>()
  for (const { file, line } of uses)
    lines.set(file, [...(lines.get(file) ?? []), line])
  return [...lines].map(([file, at]) => `${file}:${at.join(', ')}`)
}

// Not `theme.d.ts`: TypeScript ignores a `.d.ts` file next to a `.ts` file with
// the same name, and many apps have a `theme.ts`.
const THEME_REGISTRATION_FILE = 'rootnative.d.ts'

const THEME_REGISTRATION = [
  "declare module '@rootnative/core' {",
  '  interface Register {',
  '    theme: MaterialTheme',
  '  }',
  '}',
]

/**
 * Core 0.3.0 has no Material Design 3 defaults: the theme of a `ThemeProvider`
 * with no `theme`, and the type of a `useTheme()` with no type.
 */
async function checkDefaultTheme(
  uses: DefaultThemeUse[],
  context: OldNamesContext,
): Promise<void> {
  const { oldNames } = context
  const isRemoved = oldNames === 'removed'
  const providers = uses.filter(({ kind }) => kind === 'provider')
  const types = uses.filter(({ kind }) => kind === 'type')
  const names: string[] = []

  if (providers.length > 0) {
    names.push('lightTheme')
    logCheck(
      statusOf(oldNames, 'warn'),
      isRemoved
        ? '`ThemeProvider` has no `theme`, so `useTheme` returns a theme with no tokens:'
        : `\`ThemeProvider\` has no \`theme\`. ${LATER[oldNames]} removes the default theme that \`useTheme\` returns:`,
    )
    for (const line of filesWithLines(providers))
      console.log(`         ${line}`)
    console.log(`         Write: ${chalk.bold('theme={lightTheme}')}`)
    console.log(
      '         Before 0.3.0, the default was this light Material Design 3 theme, so the look stays the same',
    )
  }
  if (types.length > 0) {
    names.push('MaterialTheme')
    const files = new Set(types.map(({ file }) => file)).size
    const where = `in ${types.length} place(s) in ${files} file(s)`
    // With 0.3.0, `useTheme()` with no type is right for an app that reads no
    // MD3 token, so it's no warning there.
    logCheck(
      statusOf(oldNames, 'info'),
      isRemoved
        ? `\`useTheme()\` has no type ${where}, so it returns \`BaseTheme\`. For an MD3 theme, register the type one time:`
        : `\`useTheme()\` has no type ${where}. ${LATER[oldNames]} returns \`BaseTheme\` there, not \`MaterialTheme\`. Register the type one time:`,
    )
    console.log(
      `         Add a file, for example ${chalk.bold(THEME_REGISTRATION_FILE)}, with:`,
    )
    for (const line of THEME_REGISTRATION)
      console.log(`           ${chalk.bold(line)}`)
    console.log(
      `         It needs @rootnative/core 0.3.1 or later. With an older core, write ${chalk.bold('useTheme<MaterialTheme>()')} at each call.`,
    )
    console.log('         The calls:')
    for (const line of filesWithLines(types)) console.log(`           ${line}`)
  }
  if (names.length > 0)
    await printNewHomes([{ names, from: '@rootnative/core' }], context)
}

async function listOldImports(
  own: OldImport[],
  context: OldNamesContext,
): Promise<void> {
  const files = new Set(own.map(({ file }) => file)).size
  if (context.oldNames === 'removed') {
    logCheck(
      'fail',
      `${files} file(s) import a name that moved to another package:`,
    )
  } else if (context.oldNames === 'preview') {
    logCheck(
      'info',
      `${files} file(s) import a name that 0.3.0 moves to another package:`,
    )
  } else {
    logCheck(
      'warn',
      `${files} file(s) import a deprecated name. A later release removes it:`,
    )
  }
  for (const { file, line, names, from } of own) {
    console.log(`         ${file}:${line}  ${names.join(', ')} from '${from}'`)
  }
  await printNewHomes(own, context)
}

/** Where each moved name is now, in this project. */
async function resolveHomes({ cwd, config }: OldNamesContext): Promise<{
  homeOf: HomeOf
  /** The project takes the themes from a file of its own. */
  usesThemeFile: boolean
  hasThemeFile: boolean
}> {
  const deps = getProjectDeps(cwd)
  const usesPackage = COMPONENT_PACKAGES.some((name) => name in deps)
  const themePath = config
    ? path.join(resolveAliasPath(config.aliases.lib, cwd), `${THEME_MODULE}.ts`)
    : null
  const hasThemeFile = themePath !== null && (await fs.pathExists(themePath))
  const usesThemeFile = config !== null && (hasThemeFile || !usesPackage)

  const homeOf: HomeOf = (name, from) => {
    if (from.endsWith('/dynamic-color'))
      return '@rootnative/material3/dynamic-color'
    // The theme file has no copy of the next two: the color engine is too big
    // for one, and `ThemeProvider` makes the transitions.
    if (from.endsWith('/create-theme'))
      return '@rootnative/material3/create-theme'
    return usesThemeFile && name !== 'motionTransitions'
      ? `${config.aliases.lib}/${THEME_MODULE}`
      : '@rootnative/material3/theme'
  }
  return { homeOf, usesThemeFile, hasThemeFile }
}

async function printNewHomes(
  imports: Pick<OldImport, 'names' | 'from'>[],
  context: OldNamesContext,
): Promise<void> {
  const { cwd, oldNames } = context
  const deps = getProjectDeps(cwd)
  const { homeOf, usesThemeFile, hasThemeFile } = await resolveHomes(context)

  const homes = new Map<string, Set<string>>()
  for (const { names, from } of imports) {
    for (const name of names) {
      const home = homeOf(name, from)
      homes.set(home, (homes.get(home) ?? new Set()).add(name))
    }
  }
  const needsPackage = [...homes.keys()].some((home) =>
    home.startsWith('@rootnative/material3'),
  )

  for (const [home, names] of homes) {
    console.log(
      `         Import from ${chalk.bold(`'${home}'`)}: ${[...names].sort().join(', ')}`,
    )
  }
  // The commands below don't work with a core that has only the old names.
  if (oldNames === 'preview') return
  if (usesThemeFile && !hasThemeFile) {
    console.log(
      `         Run: ${chalk.bold(REFRESH_COPIES)} to get that theme file`,
    )
  }
  if (needsPackage && !('@rootnative/material3' in deps)) {
    // In 0.2.4, `@rootnative/components` has the code of the package and is a
    // peer of it.
    const install = installForCore(
      oldNames === 'removed'
        ? ['@rootnative/material3']
        : ['@rootnative/material3', '@rootnative/components'],
      context,
    )
    printRun(context.printed, install)
  }
}

const isPackageHome = (home: string): boolean =>
  home.startsWith('@rootnative/material3')

/** True when `include` of the tsconfig admits a `.d.ts` file at the root. */
async function tsconfigReadsRootFiles(cwd: string): Promise<boolean> {
  try {
    const raw = await fs.readFile(path.join(cwd, 'tsconfig.json'), 'utf-8')
    const { include } = JSON.parse(stripJsonComments(raw)) as {
      include?: string[]
    }
    return (
      !include ||
      include.some((pattern) =>
        /^(\.\/)?(\*\*\/)?\*(\.d)?(\.ts)?$/.test(pattern),
      )
    )
  } catch {
    return true
  }
}

/**
 * `doctor --fix`: writes the changes that the checks below only list. It
 * changes the imports of the moved names in the files of the app, and adds the
 * file that registers the theme type. It leaves a copied component to
 * `upgrade --all`, and a `ThemeProvider` with no `theme` to the user.
 */
async function fixOldNames(context: OldNamesContext): Promise<void> {
  const { cwd, config, oldNames, coreVersion } = context
  if (oldNames === 'preview') {
    logCheck(
      'info',
      '`--fix` changed nothing: the new imports need `@rootnative/core` 0.2.4 or later. Update the packages first',
    )
    return
  }
  const { imports, componentImports, defaults } = await findOldImports(cwd)
  const isCopied = config ? await copiedFileTest(config, cwd) : () => false
  const { homeOf, usesThemeFile, hasThemeFile } = await resolveHomes(context)
  const deps = getProjectDeps(cwd)
  const hasMaterial3 =
    '@rootnative/material3' in deps ||
    Boolean(getInstalledPackage(cwd, '@rootnative/material3'))
  const hasComponents =
    OLD_COMPONENT_PACKAGE in deps ||
    Boolean(getInstalledPackage(cwd, OLD_COMPONENT_PACKAGE))

  const own = imports.filter(({ file }) => !isCopied(file))
  const homes = own.flatMap(({ names, from }) =>
    names.map((name) => homeOf(name, from)),
  )
  // An import of a home that the project doesn't have breaks the app.
  const missing =
    homes.some(isPackageHome) && !hasMaterial3
      ? '`@rootnative/material3` is not installed'
      : homes.some((home) => !isPackageHome(home)) &&
          usesThemeFile &&
          !hasThemeFile
        ? 'this project has no theme file yet'
        : null
  const moveComponents = !hasComponents && hasMaterial3
  const files = new Set([
    ...(missing ? [] : own.map(({ file }) => file)),
    ...(moveComponents
      ? componentImports
          .map(({ file }) => file)
          .filter((file) => !isCopied(file))
      : []),
  ])

  const changed: string[] = []
  for (const file of files) {
    const full = path.join(cwd, file)
    const source = await fs.readFile(full, 'utf-8')
    const fixed = fixImports(source, {
      homeOf,
      moveNames: !missing,
      moveComponents,
    })
    if (fixed === source) continue
    await fs.writeFile(full, fixed)
    changed.push(file)
  }

  const needsType = defaults.some(
    ({ file, kind }) => kind === 'type' && !isCopied(file),
  )
  const registration = path.join(cwd, THEME_REGISTRATION_FILE)
  // The file imports the type, so it needs the home of the type too.
  const typeHome = homeOf('MaterialTheme', CORE)
  const hasTypeHome = isPackageHome(typeHome) ? hasMaterial3 : hasThemeFile
  let added = false
  if (
    needsType &&
    hasTypeHome &&
    semver.gte(coreVersion, '0.3.1-0') &&
    !(await fs.pathExists(registration)) &&
    !(await fs.pathExists(registration.replace(/\.d\.ts$/, '.ts')))
  ) {
    await fs.writeFile(registration, themeRegistration(typeHome))
    added = true
  }

  if (missing)
    logCheck(
      'info',
      `\`--fix\` changed no import of a moved name: ${missing}. Run the install command that this run prints, then \`doctor --fix\` again`,
    )
  if (changed.length === 0 && !added) {
    if (!missing) logCheck('info', '`--fix` found nothing to change')
    return
  }
  logCheck(
    'info',
    `\`--fix\` changed ${changed.length} file(s)${added ? `, and added ${THEME_REGISTRATION_FILE}` : ''}:`,
  )
  for (const file of changed) console.log(`         ${file}`)
  if (added) {
    console.log(`         ${THEME_REGISTRATION_FILE}`)
    if (!(await tsconfigReadsRootFiles(cwd)))
      console.log(
        `         Add ${chalk.bold(THEME_REGISTRATION_FILE)} to \`include\` in tsconfig.json`,
      )
  }
  console.log(
    `         Read the changes with ${chalk.bold('git diff')}. Then run your formatter and your linter`,
  )
}

export interface DoctorOptions {
  /** Write the changes that the checks only list. */
  fix?: boolean
}

export async function doctorCommand(
  cwd: string,
  options: DoctorOptions = {},
): Promise<void> {
  logger.break()
  console.log(chalk.bold('Root Native Doctor'))
  logger.break()

  let issues = 0

  // 1. Check rootnative.json. Not having one is a valid state: `create`
  // scaffolds a project that uses the published packages and never writes it —
  // only `init` does. Gating the whole command on it made `doctor` refuse to run
  // on `create` output, which is exactly when a new user needs it, and is why
  // the missing `react-native-svg` peer below went undiagnosed.
  const initialized = await configExists(cwd)

  if (initialized) {
    logCheck('pass', 'rootnative.json found')
  } else if (
    [CORE, ...COMPONENT_PACKAGES].some((name) => name in getProjectDeps(cwd))
  ) {
    // An app that installs the packages read the `init` hint as a missing step.
    logCheck(
      'info',
      'No rootnative.json. This app installs the packages from npm, so it needs none.',
    )
  } else {
    logCheck(
      'info',
      'Not initialized for the CLI workflow (no rootnative.json). Run "rootnative init" to copy component source.',
    )
  }

  const config = initialized ? await readConfig(cwd) : null

  // 2. Check project type
  const project = await detectProject(cwd)

  if (project.type !== 'unknown') {
    logCheck(
      'pass',
      `${project.type} project detected (${project.packageManager})`,
    )
  } else {
    logCheck('fail', 'Not a React Native or Expo project')
    issues++
  }

  // 3. Check React Native version
  const pkgPath = path.resolve(cwd, 'package.json')

  if (await fs.pathExists(pkgPath)) {
    const pkg = await fs.readJSON(pkgPath)
    const allDeps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
    }
    const rnVersion = allDeps['react-native']

    if (rnVersion) {
      logCheck('pass', `react-native: ${rnVersion}`)
    } else {
      logCheck('fail', 'react-native not found in dependencies')
      issues++
    }
  }

  // 4. Check @rootnative/core
  const corePkgPath = path.resolve(
    cwd,
    'node_modules',
    '@rootnative',
    'core',
    'package.json',
  )

  let oldNames: OldNames | null = null
  let coreVersion = ''

  if (await fs.pathExists(corePkgPath)) {
    const corePkg = await fs.readJSON(corePkgPath)
    oldNames = oldNamesOf(corePkg)
    coreVersion = corePkg.version
    logCheck('pass', `@rootnative/core@${corePkg.version} installed`)
    if (semver.lt(corePkg.version, '0.3.0-0'))
      logCheck(
        'info',
        `0.3.0 has breaking changes. Before you move to it, read ${UPGRADE_GUIDE}`,
      )

    // `add` and `update` copy the source of the pinned tag. Source of another
    // version can use APIs that the installed core doesn't export.
    const coreTag = `v${corePkg.version}`
    if (config && config.registryVersion !== coreTag) {
      logCheck(
        'warn',
        `rootnative.json pins the registry to ${config.registryVersion}, but @rootnative/core ${corePkg.version} is installed. Run "rootnative upgrade" to pin ${coreTag}.`,
      )
    }
  } else {
    logCheck(
      'fail',
      '@rootnative/core not installed. Run "rootnative init" to install it.',
    )
    issues++
  }

  // 5. Check TypeScript
  if (project.hasTypeScript) {
    logCheck('pass', 'TypeScript configured')
  } else {
    logCheck(
      'warn',
      'TypeScript not detected. Root Native components use TypeScript.',
    )
  }

  // 6 and 7 describe files that only `add` writes, so they are meaningless
  // without a config to say where those files should be.
  if (config) {
    // 6. Check installed components integrity
    const componentsDir = resolveAliasPath(config.aliases.components, cwd)

    if (await fs.pathExists(componentsDir)) {
      const dirs = await fs.readdir(componentsDir)
      const componentDirs = []

      for (const dir of dirs) {
        const fullPath = path.join(componentsDir, dir)
        const stat = await fs.stat(fullPath)
        if (stat.isDirectory()) {
          componentDirs.push(dir)
        }
      }

      if (componentDirs.length > 0) {
        // Check each component has an index.ts
        let integrityOk = true

        for (const dir of componentDirs) {
          const indexPath = path.join(componentsDir, dir, 'index.ts')
          if (!(await fs.pathExists(indexPath))) {
            logCheck('warn', `Component ${dir} is missing index.ts`)
            integrityOk = false
          }
        }

        if (integrityOk) {
          logCheck(
            'pass',
            `${componentDirs.length} component(s) installed, all files present`,
          )
        }
      } else {
        logCheck(
          'warn',
          'No components installed yet. Run "rootnative add <component>".',
        )
      }
    } else {
      logCheck(
        'warn',
        `Components directory not found at ${config.aliases.components}`,
      )
    }

    // 7. Check utils barrel
    const libDir = resolveAliasPath(config.aliases.lib, cwd)
    const barrelPath = path.join(libDir, 'rootnative-utils.ts')

    if (await fs.pathExists(barrelPath)) {
      logCheck('pass', 'Utility barrel file present')
    } else {
      if (await fs.pathExists(componentsDir)) {
        const dirs = await fs.readdir(componentsDir)
        if (dirs.length > 0) {
          logCheck('warn', 'Utility barrel file (rootnative-utils.ts) missing')
        }
      }
    }
  }

  // 8. Check required animation peer deps. `@rootnative/inertia` is the
  // animation layer every interactive component imports; it in turn requires
  // reanimated + worklets, so a missing install breaks all animated
  // components at require time.
  const nodeModules = path.resolve(cwd, 'node_modules')

  const inertia = getInstalledPackage(cwd, INERTIA)
  const core = getInstalledPackage(cwd, '@rootnative/core')
  const inertiaRange = core ? inertiaRangeOf(core) : undefined
  if (inertia && inertiaRange && !fitsRange(inertia.version, inertiaRange)) {
    logCheck(
      'fail',
      `${INERTIA}@${inertia.version} installed, but @rootnative/core ${core?.version} needs ${inertiaRange}.`,
    )
    if (isNewerThanRange(inertia.version, inertiaRange)) {
      // The install command of the range moves inertia back one line. A newer
      // core admits this inertia, so the move is forward.
      console.log(
        `         Your inertia is newer than this core admits. Run: ${chalk.bold(`npx rootnative@${getCliVersion()} upgrade`)}`,
      )
      console.log(
        `         If this line stays after that, add ${chalk.bold('--latest')}: then only a newer line of core admits it`,
      )
    } else {
      const fix = getInstallCommand(
        project.packageManager,
        inertiaInstallSpecs(inertiaRange, getProjectDeps(cwd)),
      )
      console.log(`         Run: ${chalk.bold(fix)}`)
    }
    issues++
  } else if (inertia) {
    logCheck('pass', `${INERTIA}@${inertia.version} installed`)
  } else {
    logCheck(
      'fail',
      '@rootnative/inertia not installed (required by all animated components). Run "rootnative upgrade" or install it with react-native-reanimated and react-native-worklets.',
    )
    issues++
  }

  // 9. Check that the packages that release together fit each other
  const printed = new Set<string>()
  issues += checkPackageVersions(cwd, project, printed)

  // 10. Check the peers that the project loads: through the root entry of the
  // package, or through a component that `add` copied. A project that copied
  // only Typography needs neither, so a missing peer is no issue there.
  const projectDeps = getProjectDeps(cwd)
  const usedPackage = COMPONENT_PACKAGES.find((name) => name in projectDeps)
  const copiedSource = config
    ? await readCopiedSource(resolveAliasPath(config.aliases.components, cwd))
    : ''

  for (const peer of ROOT_ENTRY_PEERS) {
    if (await fs.pathExists(path.join(nodeModules, peer))) {
      logCheck('pass', `${peer} installed`)
      continue
    }

    const importedByCopy = copiedSource.includes(`from '${peer}'`)
    if (!usedPackage && !importedByCopy) continue

    const reason = usedPackage
      ? `${usedPackage} loads it with every import from the root entry`
      : 'a component that you added imports it'
    logCheck('fail', `${peer} is not installed — ${reason}.`)
    console.log(
      `         Run: ${chalk.bold(getPeerInstallCommand(project, [peer]))}`,
    )
    issues++
  }

  // 11. Check optional peer deps
  const vectorIconsInstalled = await fs.pathExists(
    path.join(
      nodeModules,
      '@react-native-vector-icons',
      'material-design-icons',
    ),
  )
  if (vectorIconsInstalled) {
    logCheck(
      'pass',
      '@react-native-vector-icons/material-design-icons installed',
    )
  } else {
    logCheck(
      'warn',
      '@react-native-vector-icons/material-design-icons not installed (needed by mdiResolver for string icon names)',
    )
  }

  // 12. Name each import that core 0.3.0 breaks
  if (oldNames) {
    const context = { cwd, config, project, oldNames, coreVersion, printed }
    if (options.fix) await fixOldNames(context)
    issues += await checkOldImports(context)
  }

  // 13. Check for the theme import that an older CLI leaves
  if (config && (await hasUnresolvedTheme(config, cwd, copiedSource))) {
    logCheck(
      'fail',
      "A copied component imports '../theme', and this project has no such folder. An older version of the CLI copied it.",
    )
    console.log(
      `         Run: ${chalk.bold(`npx rootnative@${getCliVersion()} upgrade --all`)}`,
    )
    issues++
  }

  logger.break()

  if (issues > 0) {
    logger.error(`${issues} issue(s) found.`)
    // Exit non-zero so CI and `&&` chains can gate on a healthy project. Only
    // `fail` rows increment `issues` — `warn` and `info` never do, so a project
    // straight out of `create` exits zero once its required peers are present.
    // Set rather than thrown: the checks above already reported themselves, and
    // `handleError` would print a redundant second message.
    process.exitCode = 1
  } else {
    logger.success('All checks passed!')
  }

  logger.break()
}
