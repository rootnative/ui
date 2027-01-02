import semver from 'semver'
import { fetchPackument, getInstalledPackage, lineOf } from './core-version'
import type { CorePackument, PackageRelease } from './core-version'
import { fitsRange } from './inertia'

const CORE = '@rootnative/core'
const MATERIAL3 = '@rootnative/material3'
const COMPONENTS = '@rootnative/components'

/** The packages that release with core. */
const WITH_CORE = [MATERIAL3, COMPONENTS, '@rootnative/icons'] as const

/** The packages that release together, with one version. */
const RELEASED_TOGETHER = [CORE, ...WITH_CORE] as const

/** The page that leads an app from an older version to 0.3.0. */
export const UPGRADE_GUIDE = 'https://rootnative.org/ui/upgrade-0-3/'

const CHANGELOG = 'https://github.com/rootnative/ui/blob/main/CHANGELOG.md'

/** The page to read before a move from `from` to the newer line of `to`. */
export function notesFor(from: string, to: string): string {
  return semver.lt(from, '0.3.0-0') && semver.gte(to, '0.3.0-0')
    ? UPGRADE_GUIDE
    : CHANGELOG
}

/** The spec that installs `name` in the line of `version`. */
export function sameLineSpec(name: string, version: string): string {
  return `${name}@~${version}`
}

/**
 * The spec that installs `version` of `name` and keeps the range style of the
 * project. `entry` is the text in `package.json`: a `~` or a `^` range gives a
 * `~` range, because a line is the first two digits. Each other entry gives
 * the exact version.
 */
export function specLike(
  name: string,
  version: string,
  entry: string | undefined,
): string {
  return entry && /^[~^]/.test(entry.trim())
    ? sameLineSpec(name, version)
    : `${name}@${version}`
}

export interface VersionMismatch {
  /** One sentence for each peer that is missing or has a wrong version. */
  problems: string[]
  /** The specs that put each package on the newest installed line. */
  install: string[]
  /** True when the specs move a package across the 0.3.0 changes. */
  crossesUpgrade: boolean
}

/**
 * Compares the installed packages that release together. A package manager
 * that installs no peers, or an update of only one package, leaves versions
 * that don't fit each other, and the errors that follow name neither cause.
 */
export function findVersionMismatch(cwd: string): VersionMismatch | null {
  const installed = new Map<string, PackageRelease>()
  for (const name of RELEASED_TOGETHER) {
    const release = getInstalledPackage(cwd, name)
    if (release) installed.set(name, release)
  }

  const problems: string[] = []
  const wrong = new Set<string>()
  for (const [name, release] of installed) {
    for (const peer of RELEASED_TOGETHER) {
      const range = release.peerDependencies?.[peer]
      if (!range || release.peerDependenciesMeta?.[peer]?.optional) continue

      const found = installed.get(peer)
      if (!found) {
        problems.push(
          `${name}@${release.version} needs ${peer}, and it isn't installed`,
        )
        wrong.add(peer)
      } else if (!fitsRange(found.version, range)) {
        problems.push(
          `${name}@${release.version} needs ${peer} ${range}, but ${found.version} is installed`,
        )
        wrong.add(name).add(peer)
      }
    }
  }
  if (problems.length === 0) return null

  const versions = [...installed.values()].map(({ version }) => version)
  const [newest] = semver.rsort(versions)
  const isBehind = (name: string) => {
    const version = installed.get(name)?.version
    return !version || lineOf(version) !== lineOf(newest)
  }
  const behind = [...wrong].filter(isBehind)
  const names = new Set(behind.length > 0 ? behind : wrong)
  // From 0.3.0, the old package only re-exports the other one, as a peer.
  if (
    names.has(COMPONENTS) &&
    semver.gte(newest, '0.3.0-0') &&
    !installed.has(MATERIAL3)
  )
    names.add(MATERIAL3)

  return {
    problems,
    install: RELEASED_TOGETHER.filter((name) => names.has(name)).map((name) =>
      sameLineSpec(name, newest),
    ),
    crossesUpgrade:
      semver.gte(newest, '0.3.0-0') &&
      versions.some((version) => semver.lt(version, '0.3.0-0')),
  }
}

export interface PackageMove {
  name: string
  /** The installed version, or null for a package that the project lacks. */
  from: string | null
  to: string
}

/**
 * The release of a package for a version of core: the same version, or else
 * the newest stable one of that line whose core range admits it. A release
 * can leave a package out, so the same version isn't always there.
 */
export function releaseForCore(
  packument: CorePackument,
  coreVersion: string,
): PackageRelease | null {
  const same = packument.versions[coreVersion]
  if (same) return same

  const line = `~${semver.major(coreVersion)}.${semver.minor(coreVersion)}.0`
  const fitting = Object.values(packument.versions)
    .filter(({ peerDependencies }) => {
      const range = peerDependencies?.[CORE]
      return !range || fitsRange(coreVersion, range)
    })
    .map(({ version }) => version)
  const newest = semver.maxSatisfying(fitting, line)
  return newest ? packument.versions[newest] : null
}

/**
 * The packages that must move with core to `coreVersion`: each one that the
 * project has, and each one that a moved package needs as a peer. `unknown`
 * holds the names that npm has no release of for that line.
 */
export async function planMovesWithCore(
  cwd: string,
  projectDeps: Record<string, string>,
  coreVersion: string,
): Promise<{ moves: PackageMove[]; unknown: string[] }> {
  const names: string[] = WITH_CORE.filter((name) => name in projectDeps)
  const moves: PackageMove[] = []
  const unknown: string[] = []

  for (const name of names) {
    const packument = await fetchPackument(name)
    const release = packument && releaseForCore(packument, coreVersion)
    if (!release) {
      unknown.push(name)
      continue
    }

    const from = getInstalledPackage(cwd, name)?.version ?? null
    if (from !== release.version)
      moves.push({ name, from, to: release.version })
    for (const peer of WITH_CORE) {
      const isNeeded =
        release.peerDependencies?.[peer] !== undefined &&
        !release.peerDependenciesMeta?.[peer]?.optional
      if (isNeeded && !names.includes(peer)) names.push(peer)
    }
  }
  return { moves, unknown }
}
