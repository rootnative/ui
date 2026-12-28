import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'fs-extra'
import prompts from 'prompts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { updateCommand } from '../commands/update'
import { installComponents } from '../lib/installer'
import { resolveComponents } from '../lib/resolver'
import type { RootNativeConfig, UtilsRegistry } from '../lib/types'
import { buildUtilsBarrel } from '../lib/utils-barrel'

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../..',
)

const config: RootNativeConfig = {
  aliases: { components: '@/components/ui', lib: '@/lib' },
  registryUrl: 'https://registry.test',
  registryVersion: 'v0',
}

let cwd: string
const inLib = (...segments: string[]) => path.join(cwd, 'src/lib', ...segments)

/** Serves the registry and the source of this repo in place of GitHub. */
async function fetchFromRepo(url: string) {
  const file = path.join(REPO, url.replace('https://registry.test/v0/', ''))
  const content = await fs.readFile(file, 'utf-8')
  return { ok: true, json: () => JSON.parse(content), text: () => content }
}

async function install(names: string[], force: boolean) {
  await installComponents({
    config,
    cwd,
    resolution: await resolveComponents(config, names),
    project: { type: 'expo', packageManager: 'npm' },
    force,
  })
}

const add = (...names: string[]) => install(names, false)

const namesIn = (list: string) =>
  list
    .split(',')
    .map((name) => name.trim().replace(/^type\s+/, ''))
    .filter(Boolean)

/** Each name that an installed file imports and the barrel doesn't export. */
async function missingFromBarrel(): Promise<string[]> {
  const barrel = await fs.readFile(inLib('rootnative-utils.ts'), 'utf-8')
  const exported = new Set(
    [...barrel.matchAll(/\{([^}]*)\}/g)].flatMap((m) => namesIn(m[1] ?? '')),
  )
  const missing: string[] = []
  const root = path.join(cwd, 'src/components/ui')
  for (const component of await fs.readdir(root)) {
    for (const file of await fs.readdir(path.join(root, component))) {
      const source = await fs.readFile(
        path.join(root, component, file),
        'utf-8',
      )
      for (const match of source.matchAll(
        /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+'@\/lib\/rootnative-utils'/g,
      )) {
        for (const name of namesIn(match[1] ?? '')) {
          if (!exported.has(name)) missing.push(`${component}/${file}: ${name}`)
        }
      }
    }
  }
  return missing
}

beforeEach(async () => {
  cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-barrel-'))
  // Each package is present, so `add` has nothing to install.
  const { peerDependencies } = await fs.readJSON(
    path.join(REPO, 'packages/components/package.json'),
  )
  await fs.writeJSON(path.join(cwd, 'package.json'), {
    dependencies: peerDependencies,
  })
  await fs.writeJSON(path.join(cwd, 'rootnative.json'), config)
  vi.stubGlobal('fetch', vi.fn(fetchFromRepo))
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(async () => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  await fs.remove(cwd)
})

describe('the utils barrel of a project with more than one component', () => {
  it('keeps the exports of `button` after `add icon`', async () => {
    await add('button')
    await add('icon')

    expect(await missingFromBarrel()).toEqual([])
  })

  it('keeps the exports of `button` after `update icon`', async () => {
    await add('button', 'icon')
    await fs.appendFile(
      path.join(cwd, 'src/components/ui/icon/styles.ts'),
      '\n// changed\n',
    )
    prompts.inject([true])
    await updateCommand(['icon'], cwd, { all: false, dryRun: false })

    expect(await missingFromBarrel()).toEqual([])
  })

  it('repairs a barrel that lost exports', async () => {
    await add('button')
    await fs.writeFile(inLib('rootnative-utils.ts'), '')
    await add('icon')

    expect(await missingFromBarrel()).toEqual([])
  })
})

describe('a util file that is in the project already', () => {
  const printed = () =>
    vi
      .mocked(console.log)
      .mock.calls.map((args) => args.join(' '))
      .join('\n')

  it('keeps an edit, and says so', async () => {
    await add('button')
    const edited = `${await fs.readFile(inLib('rtl.ts'), 'utf-8')}\n// mine\n`
    await fs.writeFile(inLib('rtl.ts'), edited)
    await add('divider')

    expect(await fs.readFile(inLib('rtl.ts'), 'utf-8')).toBe(edited)
    expect(printed()).toContain(
      `${path.join('src/lib', 'rtl.ts')} differs from the registry`,
    )
    expect(printed()).not.toContain("doesn't export")
    expect(await missingFromBarrel()).toEqual([])
  })

  it('overwrites an edit with --force', async () => {
    await add('button')
    const original = await fs.readFile(inLib('rtl.ts'), 'utf-8')
    await fs.appendFile(inLib('rtl.ts'), '\n// mine\n')
    await install(['divider'], true)

    expect(await fs.readFile(inLib('rtl.ts'), 'utf-8')).toBe(original)
    expect(printed()).not.toContain('differs from the registry')
  })

  it("keeps the app's own file, and names what it lacks", async () => {
    const own = "export const brand = '#FF6B00'\n"
    await fs.outputFile(inLib('color.ts'), own)
    await add('button')

    expect(await fs.readFile(inLib('color.ts'), 'utf-8')).toBe(own)
    expect(printed()).toMatch(/color\.ts doesn't export alphaColor, blendColor/)
    // A barrel that lists a missing name breaks every component.
    expect(
      await fs.readFile(inLib('rootnative-utils.ts'), 'utf-8'),
    ).not.toMatch(/from '\.\/color'/)
  })

  it.each([
    ['is the same', (text: string) => text],
    ['has other line ends', (text: string) => text.replace(/\n/g, '\r\n')],
  ])('says nothing when the file %s', async (_, change) => {
    await add('button')
    const local = change(await fs.readFile(inLib('rtl.ts'), 'utf-8'))
    await fs.writeFile(inLib('rtl.ts'), local)
    await add('divider')

    expect(await fs.readFile(inLib('rtl.ts'), 'utf-8')).toBe(local)
    expect(printed()).not.toContain('differs from the registry')
  })
})

describe('buildUtilsBarrel', () => {
  const registry: UtilsRegistry = {
    color: {
      file: 'packages/utils/src/color.ts',
      exports: ['alphaColor', 'blendColor'],
      dependencies: {},
    },
    'render-icon': {
      file: 'packages/utils/src/render-icon.tsx',
      exports: ['renderIcon'],
      typeExports: ['IconSource'],
      dependencies: {},
    },
    rtl: {
      file: 'packages/utils/src/rtl.ts',
      exports: ['selectRTL', 'isRTLDirection'],
      typeExports: ['LogicalStyleKey'],
      dependencies: {},
    },
  }

  const barrel = (...lines: string[]) =>
    ['// Auto-generated by rootnative CLI. Do not edit.', ...lines, ''].join(
      '\n',
    )

  it('lists every export of a util that this run copies', async () => {
    expect(await buildUtilsBarrel(inLib(), ['color'], registry)).toBe(
      barrel("export { alphaColor, blendColor } from './color'"),
    )
  })

  it('adds a util that an earlier run copied', async () => {
    await fs.outputFile(
      inLib('render-icon.tsx'),
      "export type { IconSource } from '@rootnative/core'\n" +
        'export function renderIcon() {}\n',
    )

    expect(await buildUtilsBarrel(inLib(), ['color'], registry)).toBe(
      barrel(
        "export { alphaColor, blendColor } from './color'",
        "export { renderIcon } from './render-icon'",
        "export type { IconSource } from './render-icon'",
      ),
    )
  })

  it('leaves out a name that an older copy does not export', async () => {
    await fs.outputFile(
      inLib('rtl.ts'),
      'export const selectRTL = () => {}\nexport type LogicalStyleKey = string\n',
    )

    expect(await buildUtilsBarrel(inLib(), [], registry)).toBe(
      barrel(
        "export { selectRTL } from './rtl'",
        "export type { LogicalStyleKey } from './rtl'",
      ),
    )
  })

  it("leaves out the app's own file with the name of a util", async () => {
    await fs.outputFile(
      inLib('color.ts'),
      "// not alphaColor\nexport const brand = '#FF6B00'\n",
    )

    expect(await buildUtilsBarrel(inLib(), [], registry)).toBe(barrel())
  })
})
