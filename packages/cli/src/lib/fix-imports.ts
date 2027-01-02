import {
  componentModuleIndexes,
  CORE,
  OLD_COMPONENT_PACKAGE,
  OLD_MODULES,
  OLD_THEME_NAMES,
  withoutComments,
} from './old-imports'

/** The module that has `name` now. `from` is the module that had it before. */
export type HomeOf = (name: string, from: string) => string

export interface FixOptions {
  homeOf: HomeOf
  /** Change each import of a name that moved out of core. */
  moveNames: boolean
  /** Also change each import from the old package of the components. */
  moveComponents: boolean
}

interface Item {
  name: string
  alias: string | undefined
  isType: boolean
}

// As `NAMED_IMPORT_REGEX` of old-imports.ts, with a group for each part that
// the new statement needs, and the `;` of the statement.
const STATEMENT_REGEX =
  /^([ \t]*)(import|export)\s+(type\s+)?(?:(\w+)\s*,\s*)?\{([^}]*)\}\s*from\s*(['"])(@rootnative\/[\w/-]+)\6[ \t]*(;?)/gm

const MAX_LINE = 80

/** The items of an import list, or null for a list that this file can't read. */
function parseItems(list: string): Item[] | null {
  // A comment in the list belongs to one item, and a new statement loses it.
  if (/\/\*|\/\//.test(list)) return null
  const items: Item[] = []
  for (const text of list.split(',')) {
    if (!text.trim()) continue
    const match = /^(type\s+)?([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(text.trim())
    if (!match?.[2]) return null
    items.push({ name: match[2], alias: match[3], isType: Boolean(match[1]) })
  }
  return items
}

interface Statement {
  indent: string
  keyword: string
  isTypeOnly: boolean
  defaultName?: string
  items: Item[]
  quote: string
  from: string
  semicolon: string
}

function render(statement: Statement): string {
  const { indent, keyword, defaultName, items, quote, from, semicolon } =
    statement
  // A list of types only reads better as one `import type`.
  const isTypeOnly =
    statement.isTypeOnly ||
    (!defaultName && items.length > 0 && items.every(({ isType }) => isType))
  const names = items.map(
    ({ name, alias, isType }) =>
      `${isType && !isTypeOnly ? 'type ' : ''}${name}${alias ? ` as ${alias}` : ''}`,
  )
  const head = `${indent}${keyword} ${isTypeOnly ? 'type ' : ''}`
  const tail = ` from ${quote}${from}${quote}${semicolon}`
  if (names.length === 0) return `${head}${defaultName}${tail}`

  const lead = defaultName ? `${defaultName}, ` : ''
  const oneLine = `${head}${lead}{ ${names.join(', ')} }${tail}`
  if (oneLine.length <= MAX_LINE) return oneLine
  const lines = names.map((name) => `${indent}  ${name},`).join('\n')
  return `${head}${lead}{\n${lines}\n${indent}}${tail}`
}

const isComponentModule = (from: string): boolean =>
  from === OLD_COMPONENT_PACKAGE || from.startsWith(`${OLD_COMPONENT_PACKAGE}/`)

/**
 * `source` with each import of a moved name changed to its new module. A name
 * that didn't move stays in its statement. It leaves a statement as it is when
 * its list has a comment, and the checks of `doctor` still list that one.
 */
export function fixImports(source: string, options: FixOptions): string {
  const code = withoutComments(source)
  let result = ''
  let end = 0

  for (const match of source.matchAll(STATEMENT_REGEX)) {
    // The same text in a block comment is no import.
    if (!code.slice(match.index, match.index + match[0].length).trim()) continue
    const [text, indent = '', keyword = '', type, defaultName, list = ''] =
      match
    const quote = match[6] ?? "'"
    const from = match[7] ?? ''
    const semicolon = match[8] ?? ''
    let replacement: string | null = null

    if (isComponentModule(from)) {
      if (options.moveComponents)
        replacement = text.replace(
          `${quote}${OLD_COMPONENT_PACKAGE}`,
          `${quote}@rootnative/material3`,
        )
    } else if (options.moveNames && (from === CORE || OLD_MODULES.has(from))) {
      const items = parseItems(list)
      const moved = items?.filter(
        ({ name }) => from !== CORE || OLD_THEME_NAMES.includes(name),
      )
      // A default import from a module that is gone has no new home here.
      if (items && moved?.length && (from === CORE || !defaultName)) {
        const base = {
          indent,
          keyword,
          isTypeOnly: Boolean(type),
          quote,
          semicolon,
        }
        const kept = items.filter((item) => !moved.includes(item))
        const homes = new Map<string, Item[]>()
        for (const item of moved) {
          const home = options.homeOf(item.name, from)
          homes.set(home, [...(homes.get(home) ?? []), item])
        }
        const statements: Statement[] = []
        if (kept.length > 0 || defaultName)
          statements.push({ ...base, defaultName, items: kept, from })
        for (const [home, homeItems] of homes)
          statements.push({ ...base, items: homeItems, from: home })
        replacement = statements.map(render).join('\n')
      }
    }

    if (replacement === null) continue
    result += source.slice(end, match.index) + replacement
    end = match.index + text.length
  }
  result += source.slice(end)
  return options.moveComponents ? moveComponentModules(result) : result
}

/**
 * `source` with the new package in each other use of the old one as a module:
 * a default import, an import with no names, `require`, `import()` and a mock.
 * Each subpath keeps its name.
 */
function moveComponentModules(source: string): string {
  let result = ''
  let end = 0
  for (const index of componentModuleIndexes(withoutComments(source))) {
    result += `${source.slice(end, index)}@rootnative/material3`
    end = index + OLD_COMPONENT_PACKAGE.length
  }
  return result + source.slice(end)
}

/** The file that registers `MaterialTheme` as the theme type of the app. */
export function themeRegistration(home: string): string {
  return `import type { MaterialTheme } from '${home}'

declare module '${CORE}' {
  interface Register {
    theme: MaterialTheme
  }
}
`
}
