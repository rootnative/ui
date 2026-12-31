import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'fs-extra'
import prompts from 'prompts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { updateCommand } from '../commands/update'
import { installComponents } from '../lib/installer'
import { resolveComponents } from '../lib/resolver'
import type { RootNativeConfig } from '../lib/types'

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../..',
)
const THEME = 'registry/rootnative-theme.ts'
/** The entry of core that the components of 0.2.4 read the themes from. */
const OLD_SPECIFIER = '@rootnative/core/material'

const config: RootNativeConfig = {
  aliases: { components: '@/components/ui', lib: '@/lib' },
  registryUrl: 'https://registry.test',
  registryVersion: 'v0',
}

let cwd: string
let themePath: string

/** Serves the registry and the source of this repo in place of GitHub. */
async function readFromRepo(url: string) {
  const file = url.replace('https://registry.test/v0/', '')
  return fs.readFile(path.join(REPO, file), 'utf-8')
}

/** `change` edits what the registry serves. */
function serve(change: (text: string, url: string) => string = (t) => t) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const text = change(await readFromRepo(url), url)
      return { ok: true, json: () => JSON.parse(text), text: () => text }
    }),
  )
}

async function add(names: string[], force = false) {
  await installComponents({
    config,
    cwd,
    resolution: await resolveComponents(config, names),
    project: { type: 'expo', packageManager: 'npm' },
    force,
  })
}

async function update(names: string[], dryRun = false) {
  if (!dryRun) prompts.inject([true])
  await updateCommand(names, cwd, { all: names.length === 0, dryRun })
}

const printed = () =>
  vi
    .mocked(console.log)
    .mock.calls.map((args) => args.join(' '))
    .join('\n')

/** The project files that import `specifier`, relative to `src`. */
async function importersOf(specifier: string): Promise<string[]> {
  const src = path.join(cwd, 'src')
  const files = await fs.readdir(src, { recursive: true, encoding: 'utf-8' })
  const found: string[] = []
  for (const file of files.filter((name) => /\.tsx?$/.test(name))) {
    const source = await fs.readFile(path.join(src, file), 'utf-8')
    if (source.includes(`from '${specifier}'`))
      found.push(file.split(path.sep).join('/'))
  }
  return found.sort()
}

beforeEach(async () => {
  cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-theme-'))
  themePath = path.join(cwd, 'src/lib/rootnative-theme.ts')
  // Each package is present, so `add` has nothing to install.
  const { peerDependencies } = await fs.readJSON(
    path.join(REPO, 'packages/material3/package.json'),
  )
  await fs.writeJSON(path.join(cwd, 'package.json'), {
    dependencies: peerDependencies,
  })
  await fs.writeJSON(path.join(cwd, 'rootnative.json'), config)
  serve()
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(async () => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  await fs.remove(cwd)
})

describe('the theme file of a project', () => {
  it('comes with the first component, and the copies import from it', async () => {
    await add(['button'])

    expect(await fs.readFile(themePath, 'utf-8')).toBe(
      await fs.readFile(path.join(REPO, THEME), 'utf-8'),
    )
    expect(await importersOf('../theme')).toEqual([])
    expect(await importersOf('./theme')).toEqual([])
    expect(await importersOf('@/lib/rootnative-theme')).toContain(
      'components/ui/button/useMaterialTheme.ts',
    )
  })

  it('does not come with a component that reads no theme', async () => {
    await add(['portal'])

    expect(await fs.pathExists(themePath)).toBe(false)
  })

  it.each([
    ['add', () => add(['divider'])],
    ['add --force', () => add(['button'], true)],
    ['update', () => update(['button'])],
    ['update --all', () => update([])],
  ])('keeps an edit after `%s`', async (_, run) => {
    await add(['button'])
    const edited = (await fs.readFile(themePath, 'utf-8')).replaceAll(
      '#6750A4',
      '#FF6B00',
    )
    await fs.writeFile(themePath, edited)
    // A change to apply, so that `update` writes.
    await fs.appendFile(
      path.join(cwd, 'src/components/ui/button/styles.ts'),
      '\n// mine\n',
    )
    await run()

    expect(await fs.readFile(themePath, 'utf-8')).toBe(edited)
    expect(printed()).not.toContain("doesn't export")
  })

  it('says in `update` that an edited file differs, with the address', async () => {
    await add(['button'])
    await fs.appendFile(themePath, '\n// mine\n')
    await update(['button'])

    expect(printed()).toContain('differs from the registry')
    expect(printed()).toContain(`https://registry.test/v0/${THEME}`)
  })

  it('says nothing about other line ends', async () => {
    await add(['button'])
    const text = await fs.readFile(themePath, 'utf-8')
    await fs.writeFile(themePath, text.replace(/\n/g, '\r\n'))
    await update(['button'])

    expect(printed()).not.toContain('differs from the registry')
  })

  it('names what an older file lacks', async () => {
    await add(['button'])
    const text = await fs.readFile(themePath, 'utf-8')
    await fs.writeFile(
      themePath,
      text.replace('export const defaultTopAppBarTokens', 'const tokens'),
    )
    await add(['divider'])

    expect(printed()).toMatch(
      /rootnative-theme\.ts doesn't export defaultTopAppBarTokens/,
    )
  })

  it('comes with `update` in a project from before the theme file', async () => {
    await add(['button'])
    await fs.remove(themePath)

    await update(['button'], true)
    expect(printed()).toContain('(new, will be added)')
    expect(await fs.pathExists(themePath)).toBe(false)

    await update(['button'])
    expect(await fs.pathExists(themePath)).toBe(true)
  })

  it('is not needed with an older registry', async () => {
    serve((text, url) => {
      if (url.endsWith(THEME)) throw new Error('HTTP 404')
      if (/\.tsx?$/.test(url))
        return text.replaceAll("from '../theme'", `from '${OLD_SPECIFIER}'`)
      return url.includes('/registry/components/')
        ? JSON.stringify({ ...JSON.parse(text), theme: undefined })
        : text
    })
    await add(['button'])
    await update(['button'])

    expect(await fs.pathExists(themePath)).toBe(false)
    expect(await importersOf(OLD_SPECIFIER)).toContain(
      'components/ui/button/useMaterialTheme.ts',
    )
  })
})
