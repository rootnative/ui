/**
 * Prints the version of a release: the one that all of its packages have after
 * the bump. The git tags, the GitHub Release and the CHANGELOG section take one
 * version, and the CLI pins a project to the `v<version>` tag of core. When one
 * package was released alone before, a bump gives it another version than the
 * others, and a tag of that version names no core release.
 *
 *   node scripts/release-version.mjs <package dir...>
 */
import fs from 'node:fs'
import path from 'node:path'

const packageDirs = process.argv.slice(2)
if (packageDirs.length === 0) {
  console.error('Usage: node scripts/release-version.mjs <package dir...>')
  process.exit(1)
}

const versions = packageDirs.map((dir) => {
  const file = path.resolve('packages', dir, 'package.json')
  return { dir, version: JSON.parse(fs.readFileSync(file, 'utf8')).version }
})

if (new Set(versions.map(({ version }) => version)).size > 1) {
  const list = versions.map(({ dir, version }) => `${dir} ${version}`)
  console.error(
    `::error::The packages of this release get different versions: ${list.join(', ')}. Dispatch again with a custom_version for all of them, at least the highest one here.`,
  )
  process.exit(1)
}

console.log(versions[0].version)
