/**
 * The `@rootnative/core` peer range of the other packages and of each registry
 * entry: from a core version up to the next breaking one. Versions follow
 * modified semver, so a breaking release bumps the middle digit, and the range
 * stops there. Before, the range was `>=<version>` with no end, so a breaking
 * core `0.1.0` satisfied the peer of a `0.0.x` package.
 *
 * The range is written as `~<version>`, not as `>=<version> <x.y+1.0`. npm and
 * pnpm admit the same versions with both. Expo Snack reads only the last
 * comparator of a peer range: from `>=0.0.6 <0.1.0` it asks npm for `0.1.0`,
 * a version that doesn't exist yet, and the bundle of the package fails.
 *
 * The release workflow runs this file to write the range:
 *
 *   npx tsx scripts/core-peer-range.ts <core version> [package dir...]
 *
 * It prints the range, and writes it into each named package that has a
 * `@rootnative/core` peer or, as `@rootnative/material3` has, a
 * `@rootnative/components` peer. `build-registry.ts` imports `corePeerRange`.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export function corePeerRange(version: string): string {
  const [major, minor] = version.split('.').map(Number)
  if (
    major === undefined ||
    minor === undefined ||
    !Number.isInteger(major) ||
    !Number.isInteger(minor)
  ) {
    throw new Error(`"${version}" isn't a version such as 0.0.2.`)
  }
  return `~${version}`
}

/**
 * The packages of this repo that are a peer of another one. They release
 * together with one version, so they get the same range.
 */
const PACKAGE_PEERS = ['@rootnative/core', '@rootnative/components']

function writePeerRange(packageDir: string, range: string): void {
  const pkgPath = path.resolve(
    import.meta.dirname,
    '..',
    'packages',
    packageDir,
    'package.json',
  )
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
  const peers = PACKAGE_PEERS.filter((name) => pkg.peerDependencies?.[name])
  if (peers.length === 0) return
  for (const name of peers) pkg.peerDependencies[name] = range
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [version, ...packageDirs] = process.argv.slice(2)
  if (!version) {
    console.error(
      'Usage: npx tsx scripts/core-peer-range.ts <core version> [package dir...]',
    )
    process.exit(1)
  }
  const range = corePeerRange(version)
  for (const dir of packageDirs) writePeerRange(dir, range)
  console.log(range)
}
