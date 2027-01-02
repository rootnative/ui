import semver from 'semver'
import type { PackageRelease } from './core-version'

export const INERTIA = '@rootnative/inertia'

/** Ours, and not a native package that the Expo SDK has a version for. */
export const isRootNativePackage = (name: string): boolean =>
  name.startsWith('@rootnative/')

/** The inertia versions that a core release admits. */
export function inertiaRangeOf(core: PackageRelease): string | undefined {
  return core.peerDependencies?.[INERTIA]
}

export function fitsRange(version: string, range: string): boolean {
  return semver.satisfies(version, range, { includePrerelease: true })
}

/** True when `version` is above each version that `range` admits. */
export function isNewerThanRange(version: string, range: string): boolean {
  return semver.gtr(version, range, { includePrerelease: true })
}

/**
 * The newest line of a peer range, as one version spec with no space:
 * `~0.2.0` for `~0.1.0 || ~0.2.0`. `getInstallCommand` joins its packages with
 * spaces, so the full range would break the command.
 */
export function newestLineSpec(range: string): string {
  const [newest] = range
    .split('||')
    .map((part) => part.trim())
    .sort((a, b) =>
      semver.rcompare(
        semver.minVersion(a) ?? '0.0.0',
        semver.minVersion(b) ?? '0.0.0',
      ),
    )
  if (/^[~^]?\d+\.\d+\.\d+$/.test(newest)) return newest
  return semver.minVersion(newest)?.version ?? 'latest'
}

/**
 * The packages to install to move a project to the inertia line of `range`.
 * The adapters, such as `@rootnative/inertia-svg`, share the version of
 * inertia and admit only its line, so each one in the project moves too.
 */
export function inertiaInstallSpecs(
  range: string,
  projectDeps: Record<string, string>,
): string[] {
  const spec = newestLineSpec(range)
  const adapters = Object.keys(projectDeps).filter((name) =>
    name.startsWith(`${INERTIA}-`),
  )
  return [INERTIA, ...adapters].map((name) => `${name}@${spec}`)
}

const partsOf = (range: string) => range.split('||').map((part) => part.trim())

/**
 * The part of a peer range for the React Native version of the project:
 * `~4.7.0` of `~4.5.0 || ~4.7.0 || ~4.8.0` for React Native 0.88. Each peer
 * range has one part for each Expo SDK, in the same order, so the part of
 * React Native that fits gives the index. A range with another number of parts
 * comes back whole.
 */
export function rangeForReactNative(
  range: string,
  reactNativeRange: string | undefined,
  reactNative: string | null | undefined,
): string {
  if (!reactNativeRange || !reactNative) return range
  const parts = partsOf(range)
  const lines = partsOf(reactNativeRange)
  if (parts.length < 2 || parts.length !== lines.length) return range

  const index = lines.findIndex((line) => fitsRange(reactNative, line))
  return parts[index] ?? range
}
