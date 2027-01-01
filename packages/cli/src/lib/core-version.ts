import path from 'node:path'
import fs from 'fs-extra'
import semver from 'semver'
import { expectOk, request } from './request'
import { getCliVersion } from './version'

const NPM_REGISTRY_URL = 'https://registry.npmjs.org'

export interface PackageRelease {
  version: string
  peerDependencies?: Record<string, string>
  peerDependenciesMeta?: Record<string, { optional?: boolean }>
}

export interface CorePackument {
  /** The version that this CLI installs, see {@link versionToInstall}. */
  latest?: string
  versions: Record<string, PackageRelease>
}

/**
 * The version of core that this CLI installs, from the dist-tags on npm. That's
 * `latest`. A CLI from the dist-tag `next`, such as `0.3.0-next.0`, takes the
 * version on `next`, so `npx rootnative@next` tests the next release. Between
 * two breaking releases, `next` stays on an old version, so `latest` wins when
 * it's newer.
 */
export function versionToInstall(
  tags: Record<string, string> | undefined,
  cliVersion = getCliVersion(),
): string | undefined {
  const latest = tags?.latest
  const next = tags?.next
  if (!next || !cliVersion.includes('-next.')) return latest
  return latest && semver.gt(latest, next) ? latest : next
}

/**
 * The versions of `@rootnative/core` on npm, each with its peer ranges, or
 * null when npm gives no answer.
 */
export function fetchCorePackument(): Promise<CorePackument | null> {
  return fetchPackument('@rootnative/core')
}

/** The same for another package that releases with core. */
export async function fetchPackument(
  packageName: string,
): Promise<CorePackument | null> {
  try {
    // The abbreviated document has the peer ranges of each version, and none
    // of the README text of the full one.
    const data = await request(
      `${NPM_REGISTRY_URL}/${packageName}`,
      (response) =>
        expectOk(response).json() as Promise<{
          'dist-tags'?: Record<string, string>
          versions?: Record<string, PackageRelease>
        }>,
      { headers: { accept: 'application/vnd.npm.install-v1+json' } },
    )
    return {
      latest: versionToInstall(data['dist-tags']),
      versions: data.versions ?? {},
    }
  } catch {
    return null
  }
}

/** The version and peer ranges of a package in the project's `node_modules`. */
export function getInstalledPackage(
  cwd: string,
  packageName: string,
): PackageRelease | null {
  const pkgPath = path.resolve(
    cwd,
    'node_modules',
    ...packageName.split('/'),
    'package.json',
  )

  if (!fs.pathExistsSync(pkgPath)) return null

  const pkg = fs.readJSONSync(pkgPath)
  return {
    version: pkg.version,
    peerDependencies: pkg.peerDependencies,
    peerDependenciesMeta: pkg.peerDependenciesMeta,
  }
}

export function getProjectDeps(cwd: string): Record<string, string> {
  const pkgPath = path.resolve(cwd, 'package.json')

  try {
    const pkg = fs.readJSONSync(pkgPath)
    return {
      ...pkg.dependencies,
      ...pkg.devDependencies,
    }
  } catch {
    return {}
  }
}

/**
 * The react-native version of the project: the installed one, or else the
 * lowest version that its `package.json` range admits. Null when neither
 * exists.
 */
export function getProjectReactNative(cwd: string): string | null {
  const installed = getInstalledPackage(cwd, 'react-native')
  if (installed?.version) return installed.version

  const pkgPath = path.resolve(cwd, 'package.json')
  if (!fs.pathExistsSync(pkgPath)) return null
  const pkg = fs.readJSONSync(pkgPath)
  const range = pkg.dependencies?.['react-native']
  if (typeof range !== 'string') return null
  return semver.validRange(range)
    ? (semver.minVersion(range)?.version ?? null)
    : null
}

/**
 * The line of a version: its first two digits, such as `0.1` for `0.1.5`. A
 * breaking change moves to a new line, and a release branch holds one line.
 */
export function lineOf(version: string): string {
  return `${semver.major(version)}.${semver.minor(version)}`
}

/**
 * The newest stable version in the line of `installed`, or `installed` when
 * npm has no newer one.
 */
export function newestInLine(
  packument: CorePackument,
  installed: string,
): string {
  return (
    semver.maxSatisfying(Object.keys(packument.versions), `~${installed}`) ??
    installed
  )
}

/** Tells if a version admits the react-native version of the project. */
export function fitsReactNative(
  release: PackageRelease,
  reactNative: string,
): boolean {
  const range = release.peerDependencies?.['react-native']
  if (!range) return true
  return semver.satisfies(reactNative, range, { includePrerelease: true })
}

/**
 * The newest stable version, up to `latest`, whose react-native peer range
 * admits the project's react-native. Null when none does.
 */
export function newestFitting(
  packument: CorePackument,
  reactNative: string,
): string | null {
  const fitting = Object.values(packument.versions)
    .filter((release) => fitsReactNative(release, reactNative))
    .map((release) => release.version)
  const upToLatest = packument.latest ? `<=${packument.latest}` : '*'
  return semver.maxSatisfying(fitting, upToLatest)
}
