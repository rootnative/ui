// Builds this package: one file for each entry of `@rootnative/components`,
// and each file re-exports that entry.
//
//   node build.mjs          # check the maps of package.json, then write dist
//   node build.mjs --sync   # write the maps of package.json
//
// The package has no code of its own, so it adds no second copy of a React
// context. For the same reason `@rootnative/components` is a peer and not a
// dependency: with a dependency, an app that still has an older version of it
// gets two copies, and a provider of one never meets a hook of the other.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const SOURCE = '@rootnative/components'

const manifestPath = join(import.meta.dirname, 'package.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const source = JSON.parse(
  readFileSync(join(import.meta.dirname, '../components/package.json'), 'utf8'),
)

/** The subpaths of the source with the slash, such as `/button`. Root: ''. */
const entries = Object.keys(source.exports)
  .filter((subpath) => subpath !== './package.json')
  .map((subpath) => subpath.slice(1))

const maps = {
  // No `react-native` condition: the bundler applies it when it resolves the
  // import of the source.
  exports: {
    './package.json': './package.json',
    ...Object.fromEntries(
      entries.map((entry) => [
        `.${entry}`,
        {
          types: `./dist${entry}/index.d.ts`,
          default: `./dist${entry}/index.js`,
        },
      ]),
    ),
  },
  typesVersions: {
    '*': Object.fromEntries(
      entries
        .filter((entry) => entry !== '')
        .map((entry) => [entry.slice(1), [`dist${entry}/index.d.ts`]]),
    ),
  },
}

if (process.argv.includes('--sync')) {
  writeFileSync(
    manifestPath,
    `${JSON.stringify({ ...manifest, ...maps }, null, 2)}\n`,
  )
  console.log(`Wrote ${entries.length} entries to package.json.`)
  process.exit(0)
}

for (const [key, expected] of Object.entries(maps)) {
  if (JSON.stringify(manifest[key]) === JSON.stringify(expected)) continue
  console.error(
    `"${key}" of packages/material3/package.json doesn't have the entries of ` +
      `${SOURCE}. Run \`pnpm --filter ${manifest.name} run sync\`.`,
  )
  process.exit(1)
}

const dist = join(import.meta.dirname, 'dist')
rmSync(dist, { recursive: true, force: true })
for (const entry of entries) {
  const line = `export * from '${SOURCE}${entry}'\n`
  for (const extension of ['js', 'd.ts']) {
    const file = join(dist, entry, `index.${extension}`)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, line)
  }
}
console.log(`Wrote ${entries.length} entries to dist.`)
