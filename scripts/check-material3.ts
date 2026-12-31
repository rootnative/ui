/**
 * Fails when an entry of `@rootnative/components` doesn't export the same names
 * as that entry of `@rootnative/material3`.
 *
 * Each entry of `components` is one `export * from` line. TypeScript doesn't
 * report an `export *` that exports nothing: a source that doesn't resolve, or
 * a default export, which `export *` leaves out. This script reads the built
 * `.d.ts` files, where both show.
 *
 * Usage:
 *   npx tsx scripts/check-material3.ts        # requires a prior build
 */
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const PACKAGES = path.resolve(import.meta.dirname, '../packages')

function typeEntries(dir: string): Map<string, string> {
  const root = path.join(PACKAGES, dir)
  const { exports } = JSON.parse(
    fs.readFileSync(path.join(root, 'package.json'), 'utf8'),
  ) as { exports: Record<string, string | { types: string }> }

  const entries = new Map<string, string>()
  for (const [subpath, target] of Object.entries(exports)) {
    if (typeof target === 'string') continue
    const file = path.join(root, target.types)
    if (!fs.existsSync(file)) {
      console.error(
        `${path.relative(PACKAGES, file)} not found — run \`pnpm run build\` first.`,
      )
      process.exit(1)
    }
    entries.set(subpath, file)
  }
  return entries
}

const source = typeEntries('material3')
const shell = typeEntries('components')

// One program for every file: a program for each entry loads the types of
// React Native again each time.
const program = ts.createProgram([...source.values(), ...shell.values()], {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  skipLibCheck: true,
  noEmit: true,
})
const checker = program.getTypeChecker()

function exportedNames(file: string | undefined): string[] {
  const sourceFile = file && program.getSourceFile(file)
  const symbol = sourceFile && checker.getSymbolAtLocation(sourceFile)
  if (!symbol) return []
  return checker.getExportsOfModule(symbol).map((name) => name.getName())
}

const problems: string[] = []
let count = 0

for (const subpath of new Set([...source.keys(), ...shell.keys()])) {
  const expected = exportedNames(source.get(subpath))
  const actual = exportedNames(shell.get(subpath))
  count += expected.length

  const missing = expected.filter((name) => !actual.includes(name))
  const extra = actual.filter((name) => !expected.includes(name))
  if (expected.length === 0) {
    problems.push(`${subpath}: @rootnative/material3 exports no name.`)
  }
  if (missing.length > 0) {
    problems.push(`${subpath}: missing ${missing.join(', ')}.`)
  }
  if (extra.length > 0) {
    problems.push(`${subpath}: not in the source: ${extra.join(', ')}.`)
  }
}

if (problems.length > 0) {
  console.error(
    '@rootnative/components and @rootnative/material3 differ:\n\n' +
      problems.map((problem) => `  ${problem}`).join('\n'),
  )
  process.exit(1)
}

console.log(
  `@rootnative/components has the ${source.size} entries and the ${count} names of @rootnative/material3.`,
)
