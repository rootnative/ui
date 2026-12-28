import os from 'node:os'
import path from 'node:path'
import { execa } from 'execa'
import fs from 'fs-extra'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { upgradeCommand } from '../commands/upgrade'
import { DEFAULT_CONFIG } from '../lib/config'
import { formatCommand } from '../lib/detector'
import { installComponents } from '../lib/installer'
import type { ProjectType, ResolutionResult } from '../lib/types'

vi.mock('execa', () => ({ execa: vi.fn(async () => ({})) }))

const RANGES = {
  'react-native': '~0.86.0 || ~0.88.0 || ~0.89.0',
  '@rootnative/inertia': '~0.1.0',
}
const REANIMATED = '~4.5.0 || ~4.7.0 || ~4.8.0'
const WORKLETS = '~0.10.0 || ~0.13.0 || ~0.14.0'

const resolution: ResolutionResult = {
  components: [],
  utils: [],
  utilFileNames: {},
  npmDependencies: {
    '@rootnative/core': '~0.2.2',
    '@rootnative/inertia': '>=0.1.0',
    'react-native-reanimated': REANIMATED,
    'react-native-worklets': WORKLETS,
    'react-native-svg': '>=15.0.0',
  },
  optionalNpmDependencies: {},
}

let cwd: string

/** The commands that ran, as a person types them. */
const ran = () =>
  vi
    .mocked(execa)
    .mock.calls.map((call) =>
      formatCommand([String(call[0]), ...(call[1] as unknown as string[])]),
    )

const printed = () =>
  vi
    .mocked(console.log)
    .mock.calls.map((args) => args.join(' '))
    .join('\n')

async function project(reactNative: string, others: string[] = []) {
  await fs.writeJSON(path.join(cwd, 'package.json'), {
    dependencies: Object.fromEntries([
      ['react-native', reactNative],
      ['@rootnative/core', '0.2.2'],
      ...others.map((name) => [name, '*']),
    ]),
  })
  await fs.outputJSON(
    path.join(cwd, 'node_modules/@rootnative/core/package.json'),
    { version: '0.2.2', peerDependencies: RANGES },
  )
}

const install = (type: ProjectType, packageManager: 'npm' | 'yarn') =>
  installComponents({
    config: DEFAULT_CONFIG,
    cwd,
    resolution,
    project: { type, packageManager },
    force: false,
  })

beforeEach(async () => {
  cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-install-'))
  vi.mocked(execa).mockClear()
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: true, json: () => ({}) })),
  )
})

afterEach(async () => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  await fs.remove(cwd)
})

describe('the packages that `add` installs', () => {
  it('lets Expo pick the native versions, and keeps ours in their line', async () => {
    await project('0.88.2')
    await install('expo', 'yarn')

    expect(ran()).toEqual([
      'npx expo install --yarn react-native-reanimated react-native-worklets react-native-svg',
      'yarn add @rootnative/inertia@~0.1.0',
    ])
  })

  it.each([
    ['0.86.3', '~4.5.0', '~0.10.0'],
    ['0.88.2', '~4.7.0', '~0.13.0'],
    ['0.89.1', '~4.8.0', '~0.14.0'],
  ])(
    'takes the versions for React Native %s without Expo',
    async (reactNative, reanimated, worklets) => {
      await project(reactNative)
      await install('react-native', 'npm')

      expect(ran()).toEqual([
        `npm install @rootnative/inertia@~0.1.0 react-native-reanimated@${reanimated} react-native-worklets@${worklets} "react-native-svg@>=15.0.0"`,
      ])
    },
  )

  it('gives the full range for a React Native that no part names', async () => {
    await project('0.87.0')
    await install('react-native', 'npm')

    expect(vi.mocked(execa).mock.calls[0]?.[1]).toContain(
      `react-native-reanimated@${REANIMATED}`,
    )
  })

  it('installs only what the project lacks', async () => {
    await project('0.88.2', [
      '@rootnative/inertia',
      'react-native-reanimated',
      'react-native-worklets',
    ])
    await install('expo', 'npm')

    expect(ran()).toEqual(['npx expo install --npm react-native-svg'])
  })

  it('prints each command when the install fails', async () => {
    vi.mocked(execa).mockRejectedValueOnce(new Error('no network'))
    await project('0.88.2')
    await install('expo', 'npm')

    expect(printed()).toContain('Run manually: npx expo install --npm')
    expect(printed()).toContain('Run manually: npm install @rootnative/inertia')
  })
})

describe('the packages that `upgrade` installs', () => {
  it('gives a new peer the version for the project', async () => {
    await project('0.88.2', ['@rootnative/inertia'])
    await fs.writeJSON(path.join(cwd, 'rootnative.json'), DEFAULT_CONFIG)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: () => ({
          'dist-tags': { latest: '0.2.3' },
          versions: {
            '0.2.3': {
              version: '0.2.3',
              peerDependencies: {
                ...RANGES,
                'react-native-reanimated': REANIMATED,
              },
            },
          },
        }),
      })),
    )
    await upgradeCommand(cwd, { yes: true })

    expect(ran()).toEqual([
      'npm install react-native-reanimated@~4.7.0',
      'npm install @rootnative/core@0.2.3',
    ])
  })
})
