import os from 'node:os'
import path from 'node:path'
import fs from 'fs-extra'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  type CorePackument,
  fetchCorePackument,
  getProjectReactNative,
  lineOf,
  newestFitting,
  newestInLine,
} from '../lib/core-version'

const RN_58 = '~0.88.0'
const RN_58_59 = '~0.88.0 || ~0.89.0'
const RN_59_60 = '~0.89.0 || ~0.90.0'

/**
 * main released 0.2.0, which dropped react-native 0.88, and the 0.1 line got
 * a backport (0.1.6) after that.
 */
function packument(latest = '0.2.1'): CorePackument {
  const release = (version: string, reactNative: string) => ({
    version,
    peerDependencies: { 'react-native': reactNative, react: '>=19.3.0' },
  })
  return {
    latest,
    versions: {
      '0.0.8': release('0.0.8', RN_58),
      '0.1.0-alpha.1': release('0.1.0-alpha.1', RN_58),
      '0.1.0': release('0.1.0', RN_58),
      '0.1.5': release('0.1.5', RN_58_59),
      '0.1.6': release('0.1.6', RN_58_59),
      '0.2.0': release('0.2.0', RN_59_60),
      '0.2.1': release('0.2.1', RN_59_60),
      '0.3.0-alpha.1': release('0.3.0-alpha.1', RN_59_60),
    },
  }
}

describe('lineOf', () => {
  it('gives the first two digits', () => {
    expect(lineOf('0.1.5')).toBe('0.1')
    expect(lineOf('1.4.0-rc.1')).toBe('1.4')
  })
})

describe('newestInLine', () => {
  it('stays in the line of the installed core', () => {
    expect(newestInLine(packument(), '0.1.5')).toBe('0.1.6')
    expect(newestInLine(packument(), '0.0.3')).toBe('0.0.8')
  })

  it('gives the installed version when the line has no newer one', () => {
    expect(newestInLine(packument(), '0.1.6')).toBe('0.1.6')
    expect(newestInLine(packument(), '0.2.1')).toBe('0.2.1')
  })

  it('takes no prerelease of a newer version', () => {
    expect(newestInLine(packument(), '0.3.0-alpha.1')).toBe('0.3.0-alpha.1')
    expect(newestInLine(packument(), '0.2.0')).toBe('0.2.1')
  })
})

describe('newestFitting', () => {
  it('takes latest when it admits the react-native of the project', () => {
    expect(newestFitting(packument(), '0.89.2')).toBe('0.2.1')
  })

  it('takes the newest older line for a react-native that latest dropped', () => {
    expect(newestFitting(packument(), '0.88.2')).toBe('0.1.6')
  })

  it('reads a prerelease of react-native inside a range', () => {
    expect(newestFitting(packument(), '0.89.1-rc.1')).toBe('0.2.1')
  })

  it('gives null when no version admits it', () => {
    expect(newestFitting(packument(), '0.80.0')).toBeNull()
  })

  it('takes no version above latest', () => {
    expect(newestFitting(packument('0.1.6'), '0.89.2')).toBe('0.1.6')
  })
})

describe('fetchCorePackument', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('asks for the abbreviated document, and reads latest and the versions', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        'dist-tags': { latest: '0.2.1' },
        versions: { '0.2.1': { version: '0.2.1' } },
      }),
    })

    await expect(fetchCorePackument()).resolves.toEqual({
      latest: '0.2.1',
      versions: { '0.2.1': { version: '0.2.1' } },
    })
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://registry.npmjs.org/@rootnative/core',
    )
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      headers: { accept: 'application/vnd.npm.install-v1+json' },
    })
  })

  it('gives null when npm gives no answer', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500 })
    await expect(fetchCorePackument()).resolves.toBeNull()
    fetchMock.mockRejectedValueOnce(new Error('ENOTFOUND'))
    await expect(fetchCorePackument()).resolves.toBeNull()
  })
})

describe('getProjectReactNative', () => {
  let tmpDir: string

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-core-'))
  })

  afterEach(async () => {
    await fs.remove(tmpDir)
  })

  it('reads the installed react-native first', async () => {
    await fs.outputJSON(path.join(tmpDir, 'package.json'), {
      dependencies: { 'react-native': '~0.88.0' },
    })
    await fs.outputJSON(
      path.join(tmpDir, 'node_modules', 'react-native', 'package.json'),
      { version: '0.88.2' },
    )
    expect(getProjectReactNative(tmpDir)).toBe('0.88.2')
  })

  it('takes the lowest version of the package.json range before an install', async () => {
    await fs.outputJSON(path.join(tmpDir, 'package.json'), {
      dependencies: { 'react-native': '~0.89.1' },
    })
    expect(getProjectReactNative(tmpDir)).toBe('0.89.1')
  })

  it('gives null with no react-native', async () => {
    await fs.outputJSON(path.join(tmpDir, 'package.json'), {})
    expect(getProjectReactNative(tmpDir)).toBeNull()
  })
})
