import os from 'node:os'
import path from 'node:path'
import { execa } from 'execa'
import fs from 'fs-extra'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { doctorCommand } from '../commands/doctor'
import { upgradeCommand } from '../commands/upgrade'
import { DEFAULT_CONFIG } from '../lib/config'
import { inertiaInstallSpecs, newestLineSpec } from '../lib/inertia'

vi.mock('execa', () => ({ execa: vi.fn(async () => ({})) }))

const OLD_RANGE = '~0.0.26 || ~0.1.0'
const NEW_RANGE = '~0.2.0'

describe('newestLineSpec', () => {
  it('takes the newest line of a range, in any order', () => {
    expect(newestLineSpec('~0.0.26 || ~0.1.0')).toBe('~0.1.0')
    expect(newestLineSpec('~0.2.0 || ~0.1.0')).toBe('~0.2.0')
    expect(newestLineSpec('^1.2.0')).toBe('^1.2.0')
  })

  it('gives a version with no space or shell character for a comparator range', () => {
    expect(newestLineSpec('>=0.1.4 <0.2.0')).toBe('0.1.4')
    expect(newestLineSpec('>=0.2.0')).toBe('0.2.0')
  })
})

describe('inertiaInstallSpecs', () => {
  it('moves each adapter of the project with inertia', () => {
    expect(
      inertiaInstallSpecs(NEW_RANGE, {
        '@rootnative/inertia': '~0.1.0',
        '@rootnative/inertia-svg': '~0.1.0',
        '@rootnative/core': '~0.2.0',
      }),
    ).toEqual(['@rootnative/inertia@~0.2.0', '@rootnative/inertia-svg@~0.2.0'])
  })
})

describe('the inertia range of core', () => {
  const release = (version: string, inertia: string) => ({
    version,
    peerDependencies: { '@rootnative/inertia': inertia },
  })
  let cwd: string
  let output: string[]

  async function installPackage(name: string, pkg: object) {
    await fs.outputJSON(
      path.join(cwd, 'node_modules', ...name.split('/'), 'package.json'),
      pkg,
    )
  }

  async function project(
    core: ReturnType<typeof release>,
    inertia: string,
    dependencies: Record<string, string> = { '@rootnative/inertia': '~0.1.0' },
  ) {
    await fs.outputJSON(path.join(cwd, 'package.json'), {
      dependencies: { 'react-native': '0.88.2', ...dependencies },
    })
    await fs.outputJSON(path.join(cwd, 'rootnative.json'), DEFAULT_CONFIG)
    await fs.outputFile(path.join(cwd, 'pnpm-lock.yaml'), '')
    await installPackage('@rootnative/core', core)
    await installPackage('@rootnative/inertia', { version: inertia })
    await installPackage('react-native-svg', { version: '15.0.0' })
  }

  const installArgs = () => vi.mocked(execa).mock.calls[0]?.[1]

  beforeEach(async () => {
    cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-inertia-'))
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
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          'dist-tags': { latest: '0.3.0' },
          versions: {
            '0.2.0': release('0.2.0', OLD_RANGE),
            '0.2.1': release('0.2.1', OLD_RANGE),
            '0.3.0': release('0.3.0', NEW_RANGE),
          },
        }),
      })),
    )
  })

  afterEach(async () => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    process.exitCode = undefined
    await fs.remove(cwd)
  })

  it('upgrade moves inertia and its adapters in the same install', async () => {
    await project(release('0.2.0', OLD_RANGE), '0.1.4', {
      '@rootnative/inertia': '~0.1.0',
      '@rootnative/inertia-svg': '~0.1.0',
    })
    await upgradeCommand(cwd, { yes: true, latest: true })
    expect(installArgs()).toEqual([
      'add',
      '@rootnative/core@0.3.0',
      '@rootnative/inertia@~0.2.0',
      '@rootnative/inertia-svg@~0.2.0',
    ])
    expect(output.join('\n')).toMatch(/npx rootnative@\S+ doctor/)
  })

  it('upgrade keeps an inertia above the range when a newer core exists', async () => {
    await project(release('0.2.0', OLD_RANGE), '0.2.3')
    await upgradeCommand(cwd, { yes: true })
    const text = output.join('\n')

    expect(installArgs()).toEqual(['add', '@rootnative/core@0.2.1'])
    expect(text).toContain('this project has 0.2.3. It stays as it is')
    expect(text).toContain('rootnative upgrade --latest')
  })

  it('upgrade names the downgrade of an inertia that no core admits', async () => {
    await project(release('0.2.1', OLD_RANGE), '0.3.0')
    await upgradeCommand(cwd, { yes: true, latest: true })

    expect(installArgs()).toEqual([
      'add',
      '@rootnative/core@0.3.0',
      '@rootnative/inertia@~0.2.0',
    ])
    expect(output.join('\n')).toContain('downgrade @rootnative/inertia@~0.2.0')
  })

  it('upgrade leaves an inertia that fits', async () => {
    await project(release('0.2.0', OLD_RANGE), '0.1.4')
    await upgradeCommand(cwd, { yes: true })
    expect(installArgs()).toEqual(['add', '@rootnative/core@0.2.1'])
    expect(output.join('\n')).not.toMatch(/npx rootnative\S* doctor/)
  })

  it('upgrade adds a missing inertia at a version that core admits', async () => {
    await project(release('0.2.0', OLD_RANGE), '0.1.4', {})
    await upgradeCommand(cwd, { yes: true })
    expect(installArgs()).toEqual([
      'add',
      '@rootnative/core@0.2.1',
      '@rootnative/inertia@~0.1.0',
    ])
  })

  it('upgrade reports a mismatch when core is already the newest', async () => {
    await project(release('0.3.0', NEW_RANGE), '0.1.4')
    await upgradeCommand(cwd, { yes: true })
    expect(execa).not.toHaveBeenCalled()
    expect(output.join('\n')).toContain('pnpm add @rootnative/inertia@~0.2.0')
  })

  it('upgrade sends an inertia above the range to the newer line of core', async () => {
    await project(release('0.2.1', OLD_RANGE), '0.2.3')
    await upgradeCommand(cwd, { yes: true })
    const text = output.join('\n')

    expect(execa).not.toHaveBeenCalled()
    expect(text).toContain(
      'this project has 0.2.3. Run: rootnative upgrade --latest',
    )
    expect(text).not.toContain('pnpm add @rootnative/inertia')
  })

  it('upgrade keeps the install command when no newer core exists', async () => {
    await project(release('0.3.0', NEW_RANGE), '0.3.0')
    await upgradeCommand(cwd, { yes: true })

    expect(output.join('\n')).toContain('pnpm add @rootnative/inertia@~0.2.0')
  })

  it('doctor fails on a mismatch and prints the fix', async () => {
    await project(release('0.3.0', NEW_RANGE), '0.1.4')
    await doctorCommand(cwd)
    expect(process.exitCode).toBe(1)
    expect(output.join('\n')).toContain('pnpm add @rootnative/inertia@~0.2.0')
  })

  it('doctor sends an inertia that is newer than the range to upgrade', async () => {
    await project(release('0.1.0', '~0.0.26'), '0.1.0')
    await doctorCommand(cwd)
    const text = output.join('\n')

    expect(process.exitCode).toBe(1)
    expect(text).toContain('Your inertia is newer than this core admits')
    expect(text).toMatch(/Run: npx rootnative@\S+ upgrade\n/)
    expect(text).not.toContain('@rootnative/inertia@~0.0.26')
  })

  it('doctor passes an inertia that fits', async () => {
    await project(release('0.3.0', NEW_RANGE), '0.2.3')
    await doctorCommand(cwd)
    expect(process.exitCode).toBeUndefined()
    expect(output.join('\n')).toContain('@rootnative/inertia@0.2.3 installed')
  })
})
