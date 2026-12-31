import path from 'node:path'
import type { RootNativeConfig, UtilsRegistry } from './types'

/**
 * How the source of a component names the MD3 themes: the theme folder next to
 * it, or the entry of core that had them in 0.2.4, which a project can pin.
 */
const THEME_SPECIFIERS = new Set([
  '../theme',
  './theme',
  '@rootnative/core/material',
])

/** A project that copies components has the theme file in place of these. */
export function isThemeImport(specifier: string): boolean {
  return THEME_SPECIFIERS.has(specifier)
}

interface TransformOptions {
  config: RootNativeConfig
  componentName: string
  installedComponents: string[]
  /**
   * The theme file in the registry. A registry from before the theme file has
   * none, and then an import of the themes stays as it is.
   */
  themeFile?: string
}

type RewriteImport = (
  match: string,
  prefix: string,
  quote: string,
  importPath: string,
) => string

// Match single-line import/export: import { ... } from '...'
const SINGLE_LINE_IMPORT_REGEX =
  /((?:import|export)\s+(?:type\s+)?(?:\{[^}]*\}|\*\s+as\s+\w+|[\w,\s]+)\s+from\s+)(['"])([^'"]+)\2/g

// Match multi-line import/export: import {\n  ...\n} from '...'
const MULTI_LINE_IMPORT_REGEX =
  /((?:import|export)\s+(?:type\s+)?\{[\s\S]*?\}\s+from\s+)(['"])([^'"]+)\2/g

// Shared modules under `packages/material3/src/` (not `src/internal/`) that
// the registry ships inside each consuming component. Keep in sync with
// SHARED_ROOT_MODULES in scripts/build-registry.ts.
const SHARED_ROOT_MODULES = new Set(['safe-area', 'elevation-shadow'])

/**
 * True for an alias a bundler resolves by prefix, e.g. `@/lib` or `~/lib`.
 *
 * A relative alias (`./lib`, `../shared/lib`) is not one: `resolveAliasPath`
 * anchors it at the project root, but an import specifier is resolved from the
 * importing file's own directory. Writing it through unchanged produced
 * `components/button/lib/rootnative-utils`, which does not exist.
 */
function isPrefixAlias(alias: string): boolean {
  return !alias.startsWith('.')
}

/**
 * The specifier that reaches `<alias>/<rest>` from inside the directory a
 * component's files are written to.
 *
 * A prefix alias is position-independent, so it is used verbatim. A relative
 * alias has to be re-anchored: both aliases resolve against the project root,
 * and the file being written sits at `<componentsAlias>/<componentName>/`, so
 * the real specifier is the path between those two directories. Uses POSIX
 * separators — this is an import specifier, not a filesystem path, so it must
 * not pick up `\` on Windows.
 */
function buildSpecifier(
  alias: string,
  rest: string,
  componentsAlias: string,
  componentName: string,
): string {
  if (isPrefixAlias(alias)) {
    return `${alias}/${rest}`
  }

  const fromDir = path.posix.join(
    toPosix(stripRelativePrefix(componentsAlias)),
    componentName,
  )
  const target = path.posix.join(toPosix(stripRelativePrefix(alias)), rest)
  const relative = path.posix.relative(fromDir, target)

  return relative.startsWith('.') ? relative : `./${relative}`
}

function stripRelativePrefix(alias: string): string {
  return alias.replace(/^\.\//, '')
}

function toPosix(value: string): string {
  return value.replace(/\\/g, '/')
}

function rewriteImports(source: string, rewrite: RewriteImport): string {
  // Multi-line regex first (greedy), then single-line for the others
  return source
    .replace(MULTI_LINE_IMPORT_REGEX, rewrite)
    .replace(SINGLE_LINE_IMPORT_REGEX, rewrite)
}

/** `registry/rootnative-theme.ts` as the module name `rootnative-theme`. */
function moduleNameOf(file: string): string {
  return path.posix.basename(file).replace(/\.tsx?$/, '')
}

/** A util sits next to the theme file, so it imports it by a relative path. */
export function transformUtilImports(
  source: string,
  themeFile?: string,
): string {
  if (!themeFile) return source
  return rewriteImports(source, (match, prefix, quote, importPath) =>
    isThemeImport(importPath)
      ? `${prefix}${quote}./${moduleNameOf(themeFile)}${quote}`
      : match,
  )
}

export function transformImports(
  source: string,
  options: TransformOptions,
): string {
  const { config, componentName, installedComponents, themeFile } = options
  const componentsAlias = config.aliases.components
  const libAlias = config.aliases.lib

  function rewriteImport(
    match: string,
    prefix: string,
    quote: string,
    importPath: string,
  ): string {
    // @rootnative/utils → local barrel
    if (importPath === '@rootnative/utils') {
      const specifier = buildSpecifier(
        libAlias,
        'rootnative-utils',
        componentsAlias,
        componentName,
      )
      return `${prefix}${quote}${specifier}${quote}`
    }

    // The MD3 themes → the theme file of the project
    if (isThemeImport(importPath) && themeFile) {
      const specifier = buildSpecifier(
        libAlias,
        moduleNameOf(themeFile),
        componentsAlias,
        componentName,
      )
      return `${prefix}${quote}${specifier}${quote}`
    }

    // @rootnative/core → keep as-is (npm package)
    if (importPath.startsWith('@rootnative/core')) {
      return match
    }

    // Shared internal files (e.g. ../internal/useStateLayer) — the installer
    // flattens them into the component's own directory
    if (importPath.startsWith('../internal/')) {
      const restOfPath = importPath.replace(/^\.\.\/internal\//, '')
      return `${prefix}${quote}./${restOfPath}${quote}`
    }

    // Shared modules that sit directly under src/ rather than in src/internal/
    // (e.g. ../safe-area). The registry ships them inside each consuming
    // component and the installer flattens them the same way.
    if (SHARED_ROOT_MODULES.has(importPath.replace(/^\.\.\//, ''))) {
      const restOfPath = importPath.replace(/^\.\.\//, '')
      return `${prefix}${quote}./${restOfPath}${quote}`
    }

    // Relative inter-component imports (e.g. ../icon-button, ../typography)
    if (importPath.startsWith('../')) {
      const targetComponent = extractComponentName(importPath)

      if (targetComponent && installedComponents.includes(targetComponent)) {
        const restOfPath = importPath.replace(/^\.\.\//, '')
        // With a relative components alias this resolves back to `../<rest>`:
        // sibling component directories, which is what the source already said.
        const specifier = buildSpecifier(
          componentsAlias,
          restOfPath,
          componentsAlias,
          componentName,
        )
        return `${prefix}${quote}${specifier}${quote}`
      }
    }

    // Same-directory imports (./styles, ./types) → keep as-is
    return match
  }

  return rewriteImports(source, rewriteImport)
}

function extractComponentName(importPath: string): string | null {
  // ../icon-button → icon-button
  // ../icon-button/types → icon-button
  const match = importPath.match(/^\.\.\/([^/]+)/)
  return match?.[1] ?? null
}

export function generateUtilsBarrel(
  utilNames: string[],
  utilExports: Record<string, string[]>,
  utilTypeExports: Record<string, string[]> = {},
): string {
  const lines = ['// Auto-generated by rootnative CLI. Do not edit.']

  for (const utilName of utilNames.sort()) {
    const exports = utilExports[utilName]
    if (exports && exports.length > 0) {
      lines.push(`export { ${exports.join(', ')} } from './${utilName}'`)
    }
    const typeExports = utilTypeExports[utilName]
    if (typeExports && typeExports.length > 0) {
      lines.push(
        `export type { ${typeExports.join(', ')} } from './${utilName}'`,
      )
    }
  }

  return lines.join('\n') + '\n'
}

/**
 * The utils barrel for a set of utils, with the value and the type exports
 * that the registry lists for each one. `add` and `update` both write the
 * barrel through `buildUtilsBarrel`, which calls this, so the two can't drift:
 * a barrel with no `export type { IconSource }` breaks each component that
 * imports the type.
 */
export function utilsBarrelFor(
  utilNames: string[],
  utilsRegistry: UtilsRegistry,
): string {
  const utilExports: Record<string, string[]> = {}
  const utilTypeExports: Record<string, string[]> = {}
  for (const utilName of utilNames) {
    const utilEntry = utilsRegistry[utilName]
    if (!utilEntry) continue
    utilExports[utilName] = utilEntry.exports
    if (utilEntry.typeExports) {
      utilTypeExports[utilName] = utilEntry.typeExports
    }
  }
  return generateUtilsBarrel(utilNames, utilExports, utilTypeExports)
}
