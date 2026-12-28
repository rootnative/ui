import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execa } from 'execa'
import fs from 'fs-extra'
import prompts from 'prompts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addCommand } from '../commands/add'
import { createCommand } from '../commands/create'
import { initCommand } from '../commands/init'
import { updateCommand } from '../commands/update'
import { upgradeCommand } from '../commands/upgrade'
import type { RootNativeConfig } from '../lib/types'

vi.mock('execa', () => ({ execa: vi.fn(async () => ({})) }))
// A script can't answer, so a question in one of these runs is a failure.
vi.mock('prompts', () => ({
  default: vi.fn(async () => {
    throw new Error('The CLI asked a question')
  }),
}))

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../..',
)

const config: RootNativeConfig = {
  aliases: { components: '@/components/ui', lib: '@/lib' },
  registryUrl: 'https://registry.test',
  registryVersion: 'v0.2.2',
}

let cwd: string
let previousExitCode: typeof process.exitCode

const divider = () => path.join(cwd, 'src/components/ui/divider/Divider.tsx')

const printed = () =>
  vi
    .mocked(console.log)
    .mock.calls.map((args) => args.join(' '))
    .join('\n')

/** Serves npm, and the registry, source and templates of this repo. */
async function fetchFromRepo(url: string) {
  if (url === 'https://registry.npmjs.org/@rootnative/core') {
    const release = { version: '0.2.2', peerDependencies: {} }
    return {
      ok: true,
      json: () => ({
        'dist-tags': { latest: '0.2.2' },
        versions: { '0.2.2': release },
      }),
    }
  }
  const file = path.join(REPO, url.split('/v0.2.2/')[1] ?? 'missing')
  if (!(await fs.pathExists(file))) return { ok: false }
  const content = await fs.readFile(file)
  return {
    ok: true,
    json: () => JSON.parse(content.toString('utf-8')),
    text: () => content.toString('utf-8'),
    arrayBuffer: () => content,
  }
}

const add = () =>
  addCommand(['divider'], cwd, { force: false, dryRun: false, yes: true })

const failInstall = () =>
  vi.mocked(execa).mockRejectedValueOnce(new Error('no network'))

beforeEach(async () => {
  cwd = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-exit-')),
  )
  await fs.writeJSON(path.join(cwd, 'package.json'), {
    dependencies: { 'react-native': '0.88.2' },
  })
  await fs.writeJSON(path.join(cwd, 'rootnative.json'), config)
  vi.mocked(execa).mockClear()
  vi.mocked(prompts).mockClear()
  vi.spyOn(process, 'cwd').mockReturnValue(cwd)
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn(fetchFromRepo))
  previousExitCode = process.exitCode
  process.exitCode = undefined
})

afterEach(async () => {
  process.exitCode = previousExitCode
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  await fs.remove(cwd)
})

describe('update', () => {
  it('fails with no name', async () => {
    await updateCommand([], cwd, { all: false, dryRun: false })

    expect(process.exitCode).toBe(1)
  })

  it('fails for a component that is not installed', async () => {
    await add()
    await updateCommand(['divider', 'card'], cwd, {
      all: false,
      dryRun: false,
    })

    expect(process.exitCode).toBe(1)
  })

  it('has nothing to do with --all in a project with no components', async () => {
    await updateCommand([], cwd, { all: true, dryRun: false })

    expect(process.exitCode).toBeUndefined()
  })

  it('writes with --yes, and asks nothing', async () => {
    await add()
    const original = await fs.readFile(divider(), 'utf-8')
    await fs.appendFile(divider(), '\n// old\n')
    await updateCommand(['divider'], cwd, {
      all: false,
      dryRun: false,
      yes: true,
    })

    expect(await fs.readFile(divider(), 'utf-8')).toBe(original)
  })
})

describe('upgrade --yes --all', () => {
  it.each([
    ['after an upgrade', '0.2.1'],
    ['on the newest version', '0.2.2'],
  ])('updates the components %s, and asks nothing', async (_, version) => {
    await fs.outputJSON(
      path.join(cwd, 'node_modules/@rootnative/core/package.json'),
      { version, peerDependencies: {} },
    )
    await add()
    const original = await fs.readFile(divider(), 'utf-8')
    await fs.appendFile(divider(), '\n// old\n')
    await upgradeCommand(cwd, { yes: true, all: true })

    expect(await fs.readFile(divider(), 'utf-8')).toBe(original)
    expect(process.exitCode).toBeUndefined()
  })
})

describe('a failed install of the npm packages', () => {
  it('fails `add`, and keeps the files', async () => {
    failInstall()
    await add()

    expect(process.exitCode).toBe(1)
    expect(await fs.pathExists(divider())).toBe(true)
    expect(printed()).toContain('Copied ')
    expect(printed()).not.toContain('Added ')
  })

  it('fails `init`, and keeps rootnative.json', async () => {
    await fs.remove(path.join(cwd, 'rootnative.json'))
    failInstall()
    await initCommand(cwd, { yes: true })

    expect(process.exitCode).toBe(1)
    expect(await fs.pathExists(path.join(cwd, 'rootnative.json'))).toBe(true)
    expect(printed()).toContain('npm install @rootnative/core@0.2.2')
    expect(printed()).not.toContain('Project initialized')
  })

  it('fails `create`, and names the install as a next step', async () => {
    failInstall()
    await createCommand('my-app', { yes: true })

    expect(process.exitCode).toBe(1)
    expect(await fs.pathExists(path.join(cwd, 'my-app/App.tsx'))).toBe(true)
    expect(printed()).toMatch(/cd my-app\n.*npm install\n.*npx expo start/)
    expect(printed()).not.toContain('is ready')
  })
})

describe('an install that works', () => {
  it.each([
    ['add', add, 'Added '],
    ['init', () => initCommand(cwd, { yes: true }), 'Project initialized'],
    ['create', () => createCommand('my-app', { yes: true }), 'is ready'],
  ])('ends `%s` with a success', async (_, run, message) => {
    await run()

    expect(process.exitCode).toBeUndefined()
    expect(execa).toHaveBeenCalled()
    expect(printed()).toContain(message)
  })
})
