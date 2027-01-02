import os from 'node:os'
import path from 'node:path'
import { execa } from 'execa'
import fs from 'fs-extra'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { upgradeCommand } from '../commands/upgrade'
import { DEFAULT_CONFIG } from '../lib/config'
import type { PackageRelease } from '../lib/core-version'
import { releaseForCore } from '../lib/package-versions'
import { getCliVersion } from '../lib/version'

vi.mock('execa', () => ({ execa: vi.fn(async () => ({})) }))
vi.mock('../commands/update', () => ({ updateCommand: vi.fn() }))

const CORE = '@rootnative/core'
const MATERIAL3 = '@rootnative/material3'
const COMPONENTS = '@rootnative/components'
const ICONS = '@rootnative/icons'

const release = (
  version: string,
  peerDependencies: Record<string, string> = {},
): PackageRelease => ({ version, peerDependencies })
const versions = (...releases: PackageRelease[]) =>
  Object.fromEntries(releases.map((item) => [item.version, item]))

/** npm, with the shape of the real releases around 0.3.0. */
const NPM: Record<string, Record<string, PackageRelease>> = {
  [CORE]: versions(release('0.2.2'), release('0.2.4'), release('0.3.0')),
  [COMPONENTS]: versions(
    release('0.2.2', { [CORE]: '~0.2.2' }),
    release('0.2.4', { [CORE]: '~0.2.4' }),
    release('0.3.0', { [MATERIAL3]: '~0.3.0' }),
  ),
  [MATERIAL3]: versions(
    release('0.2.4', { [CORE]: '~0.2.4', [COMPONENTS]: '~0.2.4' }),
    release('0.3.0', { [CORE]: '~0.3.0' }),
  ),
  [ICONS]: versions(
    release('0.2.2', { [CORE]: '~0.2.2' }),
    release('0.3.0', { [CORE]: '~0.3.0' }),
  ),
}

let cwd: string
let output: string[]

async function project(
  installed: Record<string, string>,
  { config = false, lockfile = 'yarn.lock' } = {},
) {
  await fs.outputJSON(path.join(cwd, 'package.json'), {
    dependencies: {
      'react-native': '0.88.2',
      '@rootnative/inertia': '~0.1.0',
      ...installed,
    },
  })
  await fs.outputFile(path.join(cwd, lockfile), '')
  if (config)
    await fs.outputJSON(path.join(cwd, 'rootnative.json'), DEFAULT_CONFIG)
  for (const [name, version] of Object.entries(installed)) {
    await fs.outputJSON(path.join(cwd, 'node_modules', name, 'package.json'), {
      name,
      version,
    })
  }
}

const ran = () =>
  vi
    .mocked(execa)
    .mock.calls.map(([file, args]) => [file, ...(args as string[])].join(' '))

beforeEach(async () => {
  cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-upgrade-'))
  output = []
  const record = (...args: unknown[]) => {
    output.push(args.join(' '))
  }
  vi.spyOn(console, 'log').mockImplementation(record)
  vi.spyOn(console, 'warn').mockImplementation(record)
  vi.spyOn(console, 'error').mockImplementation(record)
  vi.mocked(execa).mockClear()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const name = url.replace('https://registry.npmjs.org/', '')
      if (!NPM[name]) return { ok: false, status: 404 }
      return {
        ok: true,
        json: async () => ({
          'dist-tags': { latest: '0.3.0' },
          versions: NPM[name],
        }),
      }
    }),
  )
})

afterEach(async () => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  await fs.remove(cwd)
})

describe('upgrade, in a project that installs the packages from npm', () => {
  it('runs with no rootnative.json, and stays in the line', async () => {
    await project({ [CORE]: '0.2.2', [COMPONENTS]: '0.2.2' })
    await upgradeCommand(cwd, { yes: true })

    expect(ran()).toEqual([
      'yarn add @rootnative/core@0.2.4 @rootnative/components@0.2.4',
    ])
    expect(await fs.pathExists(path.join(cwd, 'rootnative.json'))).toBe(false)
  })

  it('moves each package to the new line, and adds material3', async () => {
    await project({
      [CORE]: '0.2.2',
      [COMPONENTS]: '0.2.2',
      [ICONS]: '0.2.2',
    })
    await upgradeCommand(cwd, { yes: true, latest: true })

    expect(ran()).toEqual([
      'yarn add @rootnative/core@0.3.0 @rootnative/components@0.3.0 @rootnative/icons@0.3.0 @rootnative/material3@0.3.0',
    ])
    expect(output.join('\n')).toContain(
      `npx rootnative@${getCliVersion()} doctor`,
    )
    expect(output.join('\n')).toContain(
      'Read https://rootnative.org/ui/upgrade-0-3/ before you go on',
    )
  })

  it('moves the packages that an update of only core left behind', async () => {
    await project({ [CORE]: '0.3.0', [COMPONENTS]: '0.2.2' })
    await upgradeCommand(cwd, { yes: true })

    expect(ran()).toEqual([
      'yarn add @rootnative/components@0.3.0 @rootnative/material3@0.3.0',
    ])
  })

  it('installs nothing when each package is on the target', async () => {
    await project({ [CORE]: '0.3.0', [MATERIAL3]: '0.3.0' })
    await upgradeCommand(cwd, { yes: true, all: true })

    expect(ran()).toEqual([])
    expect(output.join('\n')).toContain('Already on the latest version')
  })

  it('names the package that has no version for the new core', async () => {
    await project({
      [CORE]: '0.2.4',
      [MATERIAL3]: '0.2.4',
      '@rootnative/dynamic-color': '0.2.4',
    })
    await upgradeCommand(cwd, { yes: true, latest: true })

    expect(ran()).toEqual([
      'yarn add @rootnative/core@0.3.0 @rootnative/material3@0.3.0',
    ])
    expect(output.join('\n')).toContain(
      '@rootnative/dynamic-color has no version for @rootnative/core 0.3.0',
    )
  })

  it('keeps a `~` range, and gives a new package the style of core', async () => {
    await project({ [CORE]: '0.2.2', [COMPONENTS]: '0.2.2', [ICONS]: '0.2.2' })
    const file = path.join(cwd, 'package.json')
    const pkg = await fs.readJSON(file)
    Object.assign(pkg.dependencies, {
      [CORE]: '~0.2.2',
      [COMPONENTS]: '^0.2.2',
    })
    await fs.writeJSON(file, pkg)
    await upgradeCommand(cwd, { yes: true, latest: true })

    expect(ran()).toEqual([
      'yarn add @rootnative/core@~0.3.0 @rootnative/components@~0.3.0 @rootnative/icons@0.3.0 @rootnative/material3@~0.3.0',
    ])
  })

  it('fails with no terminal and no `--yes`, and installs nothing', async () => {
    await project({ [CORE]: '0.2.2', [COMPONENTS]: '0.2.2' })
    const isTTY = process.stdin.isTTY
    process.stdin.isTTY = false
    const exit = vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('exit')
    })
    try {
      await expect(upgradeCommand(cwd, { latest: true })).rejects.toThrow(
        'exit',
      )
    } finally {
      process.stdin.isTTY = isTTY
    }

    expect(exit).toHaveBeenCalledWith(1)
    expect(ran()).toEqual([])
    expect(output.join('\n')).toContain('--yes')
  })

  it('moves the packages in a project of the copy workflow too', async () => {
    await project(
      { [CORE]: '0.2.2', [ICONS]: '0.2.2' },
      { config: true, lockfile: 'pnpm-lock.yaml' },
    )
    await upgradeCommand(cwd, { yes: true, latest: true })

    expect(ran()).toEqual([
      'pnpm add @rootnative/core@0.3.0 @rootnative/icons@0.3.0',
    ])
  })
})

describe('releaseForCore', () => {
  const packument = {
    versions: versions(
      release('0.3.0', { [CORE]: '~0.3.0' }),
      release('0.3.2', { [CORE]: '~0.3.2' }),
      release('0.4.0-next.0', { [CORE]: '~0.4.0-next.0' }),
    ),
  }

  it('takes the same version', () => {
    expect(releaseForCore(packument, '0.3.0')?.version).toBe('0.3.0')
  })

  it('takes the newest of the line that admits the core', () => {
    expect(releaseForCore(packument, '0.3.1')?.version).toBe('0.3.0')
    expect(releaseForCore(packument, '0.3.3')?.version).toBe('0.3.2')
  })

  it('gives nothing for a line with no stable release', () => {
    expect(releaseForCore(packument, '0.4.0')).toBeNull()
    expect(releaseForCore(packument, '0.2.4')).toBeNull()
  })
})
