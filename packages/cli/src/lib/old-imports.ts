import path from 'node:path'
import fs from 'fs-extra'

/** The MD3 names that the root of `@rootnative/core` had before 0.3.0. */
export const OLD_THEME_NAMES: readonly string[] = [
  'Colors',
  'Elevation',
  'ElevationLevel',
  'MaterialTheme',
  'Motion',
  'MotionSpring',
  'ShadowOffset',
  'Shape',
  'Spacing',
  'StateLayer',
  'TopAppBarTokens',
  'Typography',
  'applyRoundness',
  'darkTheme',
  'defaultTopAppBarTokens',
  'lightTheme',
  'motionTransitions',
]

export interface OldImport {
  /** Relative to the project, with `/`. */
  file: string
  line: number
  names: string[]
  /** The package or the subpath that the file imports them from. */
  from: string
}

export const CORE = '@rootnative/core'

/** Each name of these is an old one. The root of core has other names too. */
export const OLD_MODULES = new Set([
  `${CORE}/create-theme`,
  // Internal: only a copied file has it, from a CLI that didn't know the theme
  // file.
  `${CORE}/material`,
  `${CORE}/material/create-theme`,
  '@rootnative/dynamic-color',
])

const NAMED_IMPORT_REGEX =
  /^[ \t]*(?:import|export)\s+(?:type\s+)?(?:\w+\s*,\s*)?\{([^}]*)\}\s*from\s*(['"])(@rootnative\/[\w/-]+)\2/gm

const SOURCE_FILE_REGEX = /\.[cm]?[jt]sx?$/

/** Folders with no source of the app. A folder with a leading dot is one too. */
const SKIPPED_DIRS = new Set([
  'node_modules',
  'android',
  'ios',
  'build',
  'coverage',
  'dist',
])

function importedNames(list: string): string[] {
  return list
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
    .split(',')
    .map((item) => item.trim().replace(/^type\s+/, ''))
    .map((item) => item.split(/\s+as\s+/)[0] ?? '')
    .filter(Boolean)
}

/** The names that `source` imports from the root of core. */
function coreNamesIn(source: string): Set<string> {
  const names = new Set<string>()
  for (const match of source.matchAll(NAMED_IMPORT_REGEX)) {
    if (match[3] !== CORE) continue
    for (const name of importedNames(match[1] ?? '')) names.add(name)
  }
  return names
}

const NAMESPACE_IMPORT_REGEX =
  /^[ \t]*import\s+(?:type\s+)?\*\s+as\s+([\w$]+)\s+from\s*(['"])(@rootnative\/[\w/-]+)\2/gm

/**
 * Each import in `source` of a name that moved to `@rootnative/material3`. For
 * a namespace import (`import * as core`), the names are the moved ones that
 * the code reads from the namespace.
 */
export function oldImportsIn(source: string, file: string): OldImport[] {
  const found: OldImport[] = []
  const isOld = (name: string, from: string) =>
    from !== CORE || OLD_THEME_NAMES.includes(name)
  const lineAt = (index: number) => source.slice(0, index).split('\n').length

  for (const match of source.matchAll(NAMED_IMPORT_REGEX)) {
    const from = match[3] ?? ''
    if (from !== CORE && !OLD_MODULES.has(from)) continue
    const names = importedNames(match[1] ?? '').filter((name) =>
      isOld(name, from),
    )
    if (names.length === 0) continue
    found.push({ file, line: lineAt(match.index), names, from })
  }

  const code = withoutComments(source)
  for (const match of code.matchAll(NAMESPACE_IMPORT_REGEX)) {
    const [, namespace = '', , from = ''] = match
    if (from !== CORE && !OLD_MODULES.has(from)) continue
    const uses = code.matchAll(
      new RegExp(
        `(?<![\\w$.])${namespace.replace(/\$/g, '\\$')}\\.([\\w$]+)`,
        'g',
      ),
    )
    const names = [...new Set([...uses].map((use) => use[1] ?? ''))]
      .filter((name) => isOld(name, from))
      .sort()
    if (names.length === 0) continue
    found.push({ file, line: lineAt(match.index), names, from })
  }
  return found.sort((a, b) => a.line - b.line)
}

/** Before 0.3.0, the components were in this package. */
export const OLD_COMPONENT_PACKAGE = '@rootnative/components'

/** The place of an import. */
export interface ImportPlace {
  /** Relative to the project, with `/`. */
  file: string
  line: number
}

// The name of the old package where code gives a module: after `from`, after
// `import` with no names, and as the first argument of `require`, `import()`
// and a mock of Jest or Vitest. The same text in other code is data, such as
// a list of package names, so it isn't a match.
const COMPONENT_MODULE_REGEX =
  /(\bfrom\s*|\bimport\s*|\b(?:require(?:\.resolve)?|import|jest\.\w+|vi\.\w+)\s*\(\s*)(['"])@rootnative\/components(?=\2|\/)/g

/**
 * The index of each use of the old package of the components as a module, in
 * code with no comments: the index of the `@` of its name.
 */
export function componentModuleIndexes(code: string): number[] {
  return [...code.matchAll(COMPONENT_MODULE_REGEX)].map(
    (match) => match.index + (match[1] ?? '').length + 1,
  )
}

/**
 * Each import in `source` from the old package of the components, in each
 * form: with names, with a default name, with no names, and as a call. An
 * import with names is at its first line.
 */
export function componentImportsIn(
  source: string,
  file: string,
): ImportPlace[] {
  const code = withoutComments(source)
  const lineAt = (index: number) => code.slice(0, index).split('\n').length
  const lines = new Set<number>()
  const named: [number, number][] = []

  for (const match of code.matchAll(NAMED_IMPORT_REGEX)) {
    const from = match[3] ?? ''
    if (
      from !== OLD_COMPONENT_PACKAGE &&
      !from.startsWith(`${OLD_COMPONENT_PACKAGE}/`)
    )
      continue
    named.push([match.index, match.index + match[0].length])
    lines.add(lineAt(match.index))
  }
  for (const index of componentModuleIndexes(code)) {
    const isNamed = named.some(([start, end]) => index >= start && index < end)
    if (!isNamed) lines.add(lineAt(index))
  }
  return [...lines].sort((a, b) => a - b).map((line) => ({ file, line }))
}

export interface DefaultThemeUse {
  /** Relative to the project, with `/`. */
  file: string
  line: number
  /** What the code leaves to the default of core. */
  kind: 'provider' | 'type'
}

/** Blanks each comment and keeps the line numbers. */
export function withoutComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (text) => text.replace(/[^\n]/g, ' '))
    .replace(/(?<!:)\/\/.*$/gm, (text) => ' '.repeat(text.length))
}

/**
 * The props of a JSX tag that starts at `start`, with each `{…}` value and each
 * string emptied, so that only the names of the props are left. A spread stays
 * as `...`.
 */
function propsAt(source: string, start: number): string {
  let props = ''
  let depth = 0
  let quote = ''
  for (let at = start; at < source.length; at++) {
    const char = source[at] ?? ''
    if (quote) {
      if (char === quote) quote = ''
    } else if (char === '"' || char === "'" || char === '`') {
      quote = char
    } else if (char === '{') {
      if (depth === 0 && /^\{\s*\.\.\./.test(source.slice(at))) props += '...'
      depth++
    } else if (char === '}') {
      depth--
    } else if (depth === 0) {
      if (char === '>') break
      props += char
    }
  }
  return props
}

/**
 * Each place in `source` that depends on the Material Design 3 defaults that
 * core had before 0.3.0: a `ThemeProvider` with no `theme`, and a `useTheme()` with no type in a
 * TypeScript file.
 */
export function defaultThemeUsesIn(
  source: string,
  file: string,
): DefaultThemeUse[] {
  const imported = coreNamesIn(source)
  const code = withoutComments(source)
  const found: DefaultThemeUse[] = []
  const add = (kind: DefaultThemeUse['kind'], index: number) =>
    found.push({ file, line: code.slice(0, index).split('\n').length, kind })

  if (imported.has('ThemeProvider')) {
    for (const match of code.matchAll(/<ThemeProvider\b/g)) {
      const props = propsAt(code, match.index + match[0].length)
      if (!/\btheme\s*=|\.\.\./.test(props)) add('provider', match.index)
    }
  }
  if (imported.has('useTheme') && /\.[cm]?tsx?$/.test(file)) {
    // A variable with a type of its own gives `useTheme` that type.
    for (const match of code.matchAll(
      /(:\s*[\w.]+\s*=\s*)?\buseTheme\(\s*\)/g,
    )) {
      if (!match[1]) add('type', match.index)
    }
  }
  return found
}

const THEME_REGISTRATION_REGEX =
  /declare\s+module\s+['"]@rootnative\/core['"]\s*\{[\s\S]*?\binterface\s+Register\s*\{[^}]*\btheme\s*:/

/**
 * True when `source` registers the theme type of the app in the `Register`
 * interface of core. Each `useTheme()` with no type then returns that type.
 */
export function registersThemeIn(source: string): boolean {
  return THEME_REGISTRATION_REGEX.test(withoutComments(source))
}

/**
 * What core 0.3.0 breaks in the source files of a project: the old imports, and
 * the uses of the default theme. It leaves out each `useTheme()` with no type
 * when a file registers the theme type of the app.
 */
export async function findOldImports(cwd: string): Promise<{
  imports: OldImport[]
  defaults: DefaultThemeUse[]
  /** The files that import `useTheme`. */
  themeReaders: string[]
  componentImports: ImportPlace[]
}> {
  const imports: OldImport[] = []
  const defaults: DefaultThemeUse[] = []
  const themeReaders: string[] = []
  const componentImports: ImportPlace[] = []
  let registersTheme = false

  async function scan(dir: string): Promise<void> {
    const entries = await fs.readdir(dir, { withFileTypes: true })
    entries.sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        if (entry.name.startsWith('.') || SKIPPED_DIRS.has(entry.name)) continue
        await scan(full)
      } else if (entry.isFile() && SOURCE_FILE_REGEX.test(entry.name)) {
        const file = path.relative(cwd, full).split(path.sep).join('/')
        const source = await fs.readFile(full, 'utf-8')
        imports.push(...oldImportsIn(source, file))
        defaults.push(...defaultThemeUsesIn(source, file))
        if (coreNamesIn(source).has('useTheme')) themeReaders.push(file)
        componentImports.push(...componentImportsIn(source, file))
        registersTheme ||= registersThemeIn(source)
      }
    }
  }

  await scan(cwd)
  // A registered theme type gives each `useTheme()` with no type that type.
  return {
    imports,
    defaults: registersTheme
      ? defaults.filter(({ kind }) => kind !== 'type')
      : defaults,
    themeReaders,
    componentImports,
  }
}
