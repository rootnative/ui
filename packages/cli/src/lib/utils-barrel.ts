import path from 'node:path'
import fs from 'fs-extra'
import { utilsBarrelFor } from './transform'
import type { UtilEntry, UtilsRegistry } from './types'

/** Whether a TypeScript source exports `name`, as a value or as a type. */
export function exportsName(source: string, name: string): boolean {
  const declared = new RegExp(
    `^export\\s+(?:async\\s+)?(?:function|const|let|class|type|interface)\\s+${name}\\b`,
    'm',
  )
  if (declared.test(source)) return true

  // `export { a, b as c }` and `export type { T } from '…'`
  for (const match of source.matchAll(/^export\s+(?:type\s+)?\{([^}]*)\}/gm)) {
    const names = (match[1] ?? '')
      .split(',')
      .map((entry) => entry.trim().split(/\s+/).pop())
    if (names.includes(name)) return true
  }
  return false
}

/** The registry's exports of a util that a local copy of it doesn't have. */
export function missingExports(source: string, entry: UtilEntry): string[] {
  return [...entry.exports, ...(entry.typeExports ?? [])].filter(
    (name) => !exportsName(source, name),
  )
}

/**
 * The utils barrel for a project: the utils that this run copies, and the
 * others that are in `libDir` already. Every installed component
 * imports from this one file, so a barrel with only the utils of this run
 * breaks the components that are already there.
 *
 * For a util that this run doesn't copy, the file itself decides which names the
 * barrel lists. An older copy can lack a name that the registry has now, and
 * the app can have a file of its own with the name of a util.
 */
export async function buildUtilsBarrel(
  libDir: string,
  utilNames: string[],
  utilsRegistry: UtilsRegistry,
): Promise<string> {
  const listed: UtilsRegistry = {}

  for (const [name, entry] of Object.entries(utilsRegistry)) {
    if (utilNames.includes(name)) {
      listed[name] = entry
      continue
    }

    const file = path.join(libDir, path.basename(entry.file))
    if (!(await fs.pathExists(file))) continue

    const source = await fs.readFile(file, 'utf-8')
    listed[name] = {
      ...entry,
      exports: entry.exports.filter((item) => exportsName(source, item)),
      typeExports: entry.typeExports?.filter((item) =>
        exportsName(source, item),
      ),
    }
  }

  return utilsBarrelFor(Object.keys(listed), listed)
}
