import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'fs-extra'
import prompts from 'prompts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCommand } from '../commands/create'

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../..',
)

/**
 * `create` deleted the folder it replaces before it fetched the template, so
 * with no network the old folder was gone and the new one was incomplete.
 */
let cwd: string
/** The end of the URL that fails, and how. */
let broken: { file: string; how: 'offline' | 'not found' } | null

async function fetchTemplate(url: string) {
  if (broken && url.endsWith(`/blank/${broken.file}`)) {
    if (broken.how === 'offline') throw new TypeError('fetch failed')
    return { ok: false, status: 404, statusText: 'Not Found' }
  }
  if (url === 'https://registry.npmjs.org/@rootnative/core') {
    return { ok: true, json: () => ({ 'dist-tags': { latest: '9.9.9' } }) }
  }
  const file = path.join(REPO, 'templates', url.split('/templates/')[1] ?? '')
  if (!(await fs.pathExists(file))) return { ok: false }
  const content = await fs.readFile(file)
  return {
    ok: true,
    text: () => content.toString('utf-8'),
    arrayBuffer: () => content,
  }
}

/** Every file below the current directory, with its content. */
async function snapshot(dir = cwd): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out[`${path.relative(cwd, full)}/`] = ''
      Object.assign(out, await snapshot(full))
    } else {
      out[path.relative(cwd, full)] = await fs.readFile(full, 'utf-8')
    }
  }
  return out
}

/** Runs `create`. The answers are the display name, then the confirmations. */
function create(name: string, ...answers: (string | boolean)[]) {
  prompts.inject(answers)
  return createCommand(name, { template: 'blank', packageManager: 'npm' })
}

beforeEach(async () => {
  cwd = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-create-')),
  )
  broken = null
  vi.spyOn(process, 'cwd').mockReturnValue(cwd)
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn(fetchTemplate))
})

afterEach(async () => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  await fs.remove(cwd)
})

describe('create, when the download fails', () => {
  it.each([
    ['the first file', 'package.json', 'offline'],
    ['the last source file', 'App.tsx', 'offline'],
    ['the last image', 'assets/favicon.png', 'offline'],
    ['a file that is not there', 'App.tsx', 'not found'],
  ] as const)('keeps the folder it replaces: %s', async (_, file, how) => {
    await fs.outputFile(path.join(cwd, 'my-app/src/work.ts'), 'my work')
    await fs.outputFile(path.join(cwd, 'my-app/package.json'), '{}')
    const before = await snapshot()

    broken = { file, how }
    await expect(create('my-app', 'My App', true)).rejects.toThrow()

    expect(await snapshot()).toEqual(before)
  })

  it('leaves no incomplete folder', async () => {
    broken = { file: 'App.tsx', how: 'offline' }
    await expect(create('my-app', 'My App')).rejects.toThrow()

    expect(await snapshot()).toEqual({})
  })

  it('leaves the files of the current directory', async () => {
    await fs.outputFile(path.join(cwd, 'package.json'), '{}')
    const before = await snapshot()

    broken = { file: 'App.tsx', how: 'offline' }
    await expect(create('.', 'My App', true)).rejects.toThrow()

    expect(await snapshot()).toEqual(before)
  })
})

describe('create, when the download works', () => {
  it('replaces the folder', async () => {
    await fs.outputFile(path.join(cwd, 'my-app/src/work.ts'), 'my work')
    await create('my-app', 'My App', true, false)

    const files = await snapshot()
    expect(files).not.toHaveProperty('my-app/src/work.ts')
    expect(JSON.parse(files['my-app/package.json'] ?? '')).toMatchObject({
      name: 'my-app',
      dependencies: { '@rootnative/core': '9.9.9' },
    })
    expect(JSON.parse(files['my-app/app.json'] ?? '').expo.name).toBe('My App')
    expect(files).toHaveProperty('my-app/App.tsx')
    expect(await fs.readFile(path.join(cwd, 'my-app/assets/icon.png'))).toEqual(
      await fs.readFile(path.join(REPO, 'templates/blank/assets/icon.png')),
    )
  })

  it('keeps the folder when the answer is no', async () => {
    await fs.outputFile(path.join(cwd, 'my-app/src/work.ts'), 'my work')
    const before = await snapshot()
    await create('my-app', 'My App', false)

    expect(await snapshot()).toEqual(before)
  })
})
