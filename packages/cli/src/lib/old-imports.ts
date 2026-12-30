import path from 'node:path'
import fs from 'fs-extra'

/** The MD3 names that the root of `@rootnative/core` deprecates. */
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

const CORE = '@rootnative/core'

/** Each name of these is an old one. The root of core has other names too. */
const OLD_MODULES = new Set([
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

/** Each import in `source` of a name that moves to `@rootnative/material3`. */
export function oldImportsIn(source: string, file: string): OldImport[] {
  const found: OldImport[] = []
  for (const match of source.matchAll(NAMED_IMPORT_REGEX)) {
    const from = match[3] ?? ''
    if (from !== CORE && !OLD_MODULES.has(from)) continue
    const names = importedNames(match[1] ?? '').filter(
      (name) => from !== CORE || OLD_THEME_NAMES.includes(name),
    )
    if (names.length === 0) continue
    const line = source.slice(0, match.index).split('\n').length
    found.push({ file, line, names, from })
  }
  return found
}

/** The old imports in the source files of a project. */
export async function findOldImports(cwd: string): Promise<OldImport[]> {
  const found: OldImport[] = []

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
        found.push(...oldImportsIn(await fs.readFile(full, 'utf-8'), file))
      }
    }
  }

  await scan(cwd)
  return found
}
