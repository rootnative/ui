import semver from 'semver'
import type { PackageRelease } from './core-version'

export const INERTIA = '@rootnative/inertia'

/** The inertia versions that a core release admits. */
export function inertiaRangeOf(core: PackageRelease): string | undefined {
  return core.peerDependencies?.[INERTIA]
}

export function fitsRange(version: string, range: string): boolean {
  return semver.satisfies(version, range, { includePrerelease: true })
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
