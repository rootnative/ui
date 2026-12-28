import path from 'node:path'
import fs from 'fs-extra'

/**
 * tsconfig allows comments, so it cannot be read with `JSON.parse` directly.
 *
 * This walks the text instead of using a regex, because a regex cannot tell a
 * comment from the same characters inside a string. The obvious
 * `/\/\*[\s\S]*?\*\/|\/\/.*` /` sees the `/*` in `"**\/*.ts"` as a block-comment
 * opener and deletes everything up to the next `*\/` — so `"include":
 * ["**\/*.ts", "**\/*.tsx"]` collapsed to `["***.tsx"]`. Every real tsconfig has
 * globs like that, and the corruption is silent: valid JSON out, wrong values.
 */
export function stripJsonComments(raw: string): string {
  let out = ''
  let inString = false
  let escaped = false

  for (let i = 0; i < raw.length; i++) {
    const char = raw[i]

    if (inString) {
      out += char
      if (escaped) {
        escaped = false
      } else if (char === '\\') {
        escaped = true
      } else if (char === '"') {
        inString = false
      }
      continue
    }

    if (char === '"') {
      inString = true
      out += char
      continue
    }

    if (char === '/' && raw[i + 1] === '*') {
      const end = raw.indexOf('*/', i + 2)
      i = end === -1 ? raw.length : end + 1
      continue
    }

    if (char === '/' && raw[i + 1] === '/') {
      while (i < raw.length && raw[i] !== '\n') i++
      out += '\n'
      continue
    }

    out += char
  }

  return out
}

export type TsconfigPatchResult =
  | { status: 'added'; prefix: string; target: string }
  | { status: 'already-mapped'; prefix: string }
  | { status: 'no-tsconfig' }
  | { status: 'not-an-alias' }
  | { status: 'failed'; error: string }

interface PathOptions {
  baseUrl?: string
  paths?: Record<string, string[]>
}

function readPathOptions(cwd: string): PathOptions {
  try {
    const raw = fs.readFileSync(path.resolve(cwd, 'tsconfig.json'), 'utf-8')
    const tsconfig = JSON.parse(stripJsonComments(raw)) as {
      compilerOptions?: PathOptions
    }
    return tsconfig.compilerOptions ?? {}
  } catch {
    return {}
  }
}

/**
 * The directory that the `paths` of the project's tsconfig give an alias, or
 * null when no entry matches. It doesn't follow `extends`.
 *
 * The rules are those of TypeScript: the longest prefix wins, and a target
 * resolves from `baseUrl`. Of many targets, new files go to the first. `add`
 * writes imports as `<alias>/<file>`, so this matches a child of the alias, and
 * `@ui` finds the entry `@ui/*`.
 */
export function resolveTsconfigPath(alias: string, cwd: string): string | null {
  const { baseUrl = '.', paths = {} } = readPathOptions(cwd)
  const child = `${alias}/`
  let best: { prefix: string; target: string } | null = null

  for (const [pattern, targets] of Object.entries(paths)) {
    const target = targets?.[0]
    if (!pattern.endsWith('*') || !target?.endsWith('*')) continue

    const prefix = pattern.slice(0, -1)
    if (!child.startsWith(prefix)) continue
    if (!best || prefix.length > best.prefix.length) {
      best = { prefix, target: target.slice(0, -1) }
    }
  }

  if (!best) return null
  return path.resolve(
    cwd,
    baseUrl,
    `${best.target}${child.slice(best.prefix.length)}`,
  )
}

/**
 * The prefix of a `@/components/ui`-style alias, and the directory that `init`
 * maps it to when the project has no mapping: `src` for a symbol such as `@` or
 * `~`, and the directory itself for a plain path such as `components/ui`.
 *
 * `resolveAliasPath` in `config.ts` falls back to the same directory, so the
 * mapping agrees with where `add` puts the files. Returns null for a relative
 * alias like `./components`, which needs no mapping.
 */
export function parseAliasPrefix(
  alias: string,
): { prefix: string; target: string } | null {
  const match = /^([^./\\][^/\\]*)\//.exec(alias)
  if (!match) return null

  const prefix = match[1]
  return { prefix, target: /^\w/.test(prefix) ? prefix : 'src' }
}

/**
 * Adds a `paths` mapping for the alias prefix `init` chose, when tsconfig has
 * none.
 *
 * Without this, every import `add` rewrites to `@/lib/rootnative-utils` is
 * unresolved: an Expo project from `create` extends `expo/tsconfig.base` and
 * declares no `paths`, so a fresh `init` + `add` produced six "Cannot find
 * module" errors. `detector.ts` only ever read this field; nothing wrote it.
 *
 * Existing `compilerOptions` survive. Comments do not — they are stripped to
 * parse, and re-emitting them would need a CST. That is why the patch is
 * skipped whenever a mapping for the prefix already exists: the common case for
 * a project with comments in its tsconfig is one that already declares paths.
 */
export async function ensureTsconfigPaths(
  cwd: string,
  alias: string,
): Promise<TsconfigPatchResult> {
  const parsed = parseAliasPrefix(alias)
  if (!parsed) return { status: 'not-an-alias' }

  const { prefix, target } = parsed
  const tsconfigPath = path.resolve(cwd, 'tsconfig.json')

  if (!(await fs.pathExists(tsconfigPath))) {
    return { status: 'no-tsconfig' }
  }

  try {
    const raw = await fs.readFile(tsconfigPath, 'utf-8')
    const tsconfig = JSON.parse(stripJsonComments(raw)) as {
      compilerOptions?: {
        baseUrl?: string
        paths?: Record<string, string[]>
      }
    }

    const key = `${prefix}/*`
    const existing = tsconfig.compilerOptions?.paths

    if (existing && key in existing) {
      return { status: 'already-mapped', prefix }
    }

    const compilerOptions = tsconfig.compilerOptions ?? {}

    tsconfig.compilerOptions = {
      ...compilerOptions,
      baseUrl: compilerOptions.baseUrl ?? '.',
      paths: {
        ...existing,
        [key]: [`./${target}/*`],
      },
    }

    await fs.writeJSON(tsconfigPath, tsconfig, { spaces: 2 })

    return { status: 'added', prefix, target }
  } catch (error) {
    return {
      status: 'failed',
      error: error instanceof Error ? error.message : String(error),
    }
  }
}
