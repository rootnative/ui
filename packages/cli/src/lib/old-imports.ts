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
}

// `create-theme` is deprecated. `material` is internal: only a copied file has
// it, from a CLI that didn't know the theme file.
const NAMED_IMPORT_REGEX =
  /^[ \t]*(?:import|export)\s+(?:type\s+)?(?:\w+\s*,\s*)?\{([^}]*)\}\s*from\s*(['"])@rootnative\/core(\/create-theme|\/material(?:\/create-theme)?)?\2/gm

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

/** Each import in `source` of a name that moves out of `@rootnative/core`. */
export function oldImportsIn(source: string, file: string): OldImport[] {
  const found: OldImport[] = []
  for (const match of source.matchAll(NAMED_IMPORT_REGEX)) {
    const all = importedNames(match[1] ?? '')
    const isRootEntry = match[3] === undefined
    const names = isRootEntry
      ? all.filter((name) => OLD_THEME_NAMES.includes(name))
      : all
    if (names.length === 0) continue
    const line = source.slice(0, match.index).split('\n').length
    found.push({ file, line, names })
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
