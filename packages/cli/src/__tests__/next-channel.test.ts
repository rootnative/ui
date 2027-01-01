import os from 'node:os'
import path from 'node:path'
import fs from 'fs-extra'
import prompts from 'prompts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCommand } from '../commands/create'
import { fetchCorePackument, versionToInstall } from '../lib/core-version'
import { resolveRegistryVersion } from '../lib/registry-version'
import { getCliVersion } from '../lib/version'

vi.mock('../lib/version', () => ({ getCliVersion: vi.fn() }))

const TAGS = { latest: '0.2.4', next: '0.3.0-next.0' }

describe('versionToInstall', () => {
  it.each([
    ['latest for a CLI from latest', TAGS, '0.2.4', '0.2.4'],
    ['next for a CLI from next', TAGS, '0.3.0-next.0', '0.3.0-next.0'],
    [
      'latest when next is an old version',
      { latest: '0.3.0', next: '0.3.0-next.2' },
      '0.3.0-next.2',
      '0.3.0',
    ],
    ['latest with no next', { latest: '0.2.4' }, '0.3.0-next.0', '0.2.4'],
    ['latest for another prerelease', TAGS, '0.3.0-rc.0', '0.2.4'],
    ['nothing with no tags', undefined, '0.3.0-next.0', undefined],
  ])('gives %s', (_, tags, cli, version) => {
    expect(versionToInstall(tags, cli)).toBe(version)
  })
})

describe.each([
  ['0.2.4', '0.2.4'],
  ['0.3.0-next.0', '0.3.0-next.0'],
])('the CLI %s', (cli, version) => {
  let cwd: string
  const urls: string[] = []

  beforeEach(async () => {
    cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-next-'))
    urls.length = 0
    vi.mocked(getCliVersion).mockReturnValue(cli)
    vi.spyOn(process, 'cwd').mockReturnValue(cwd)
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.stubGlobal('fetch', async (url: string) => {
      urls.push(url)
      if (url.endsWith('/App.tsx')) throw new TypeError('fetch failed')
      return {
        ok: true,
        json: async () => ({ 'dist-tags': TAGS, versions: {} }),
        text: async () => '{}',
      }
    })
  })

  afterEach(async () => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    await fs.remove(cwd)
  })

  it('installs its version in init and upgrade', async () => {
    expect((await fetchCorePackument())?.latest).toBe(version)
  })

  it('reads the registry of its version', async () => {
    expect(await resolveRegistryVersion()).toEqual({ version: `v${version}` })
  })

  it('reads the templates of its version', async () => {
    prompts.inject(['My App'])
    await expect(
      createCommand('my-app', { template: 'blank', packageManager: 'npm' }),
    ).rejects.toThrow()

    const templates = urls.filter((url) => url.includes('/templates/'))
    expect(templates.length).toBeGreaterThan(1)
    expect(
      templates.filter((url) => !url.includes(`/v${version}/templates/`)),
    ).toEqual([])
  })
})
