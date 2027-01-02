import os from 'node:os'
import path from 'node:path'
import fs from 'fs-extra'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { doctorCommand } from '../commands/doctor'
import type { DoctorOptions } from '../commands/doctor'
import { DEFAULT_CONFIG } from '../lib/config'
import { getCliVersion } from '../lib/version'

const SVG = 'react-native-svg'
const SAFE_AREA = 'react-native-safe-area-context'

let cwd: string
let exitCode: typeof process.exitCode

/** An Expo project with a healthy core and inertia, and `installed` next to them. */
async function project(dependencies: string[], installed: string[]) {
  await fs.outputJSON(path.join(cwd, 'package.json'), {
    dependencies: Object.fromEntries(
      ['expo', 'react-native', ...dependencies].map((name) => [name, '*']),
    ),
  })
  for (const name of [
    '@rootnative/core',
    '@rootnative/inertia',
    ...installed,
  ]) {
    await fs.outputJSON(path.join(cwd, 'node_modules', name, 'package.json'), {
      name,
      version: '0.2.2',
    })
  }
}

/** A project of the copy workflow with one component. */
async function copied(source: string) {
  await fs.outputJSON(path.join(cwd, 'rootnative.json'), DEFAULT_CONFIG)
  await fs.outputFile(
    path.join(cwd, 'src/components/ui/thing/Thing.tsx'),
    source,
  )
}

/** Runs doctor. Returns its lines, and whether it found an issue. */
async function doctor(options?: DoctorOptions) {
  await doctorCommand(cwd, options)
  const lines = vi.mocked(console.log).mock.calls.map((args) => args.join(' '))
  return { lines, failed: process.exitCode === 1 }
}

beforeEach(async () => {
  cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-doctor-'))
  exitCode = process.exitCode
  process.exitCode = undefined
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(async () => {
  process.exitCode = exitCode
  vi.restoreAllMocks()
  await fs.remove(cwd)
})

describe('doctor, the peers that the component package loads', () => {
  it.each([
    [SVG, SAFE_AREA],
    [SAFE_AREA, SVG],
  ])('fails without %s, and gives the command', async (missing, installed) => {
    await project(['@rootnative/components'], [installed])
    const { lines, failed } = await doctor()

    expect(failed).toBe(true)
    expect(lines.join('\n')).toContain(`${missing} is not installed`)
    expect(lines.join('\n')).toContain(`npx expo install ${missing}`)
    expect(lines.join('\n')).toContain(`${installed} installed`)
  })

  it('passes with both', async () => {
    await project(['@rootnative/components'], [SVG, SAFE_AREA])

    expect((await doctor()).failed).toBe(false)
  })

  it('says that an app with the packages needs no rootnative.json', async () => {
    await project(['@rootnative/core'], [SVG, SAFE_AREA])
    const text = (await doctor()).lines.join('\n')

    expect(text).toContain('This app installs the packages from npm')
    expect(text).not.toContain('rootnative init')
  })

  it('names `init` in a project with no package of ours', async () => {
    await project([], [SVG, SAFE_AREA])

    expect((await doctor()).lines.join('\n')).toContain('Run "rootnative init"')
  })

  it('names @rootnative/material3 when the project uses it', async () => {
    await project(
      ['@rootnative/components', '@rootnative/material3'],
      [SAFE_AREA],
    )
    const { lines, failed } = await doctor()

    expect(failed).toBe(true)
    expect(lines.join('\n')).toContain('@rootnative/material3 loads it')
  })

  it('needs neither when no copied component imports them', async () => {
    await project([], [])
    await copied("import { View } from 'react-native'\n")
    const { lines, failed } = await doctor()

    expect(failed).toBe(false)
    expect(lines.join('\n')).not.toContain(SAFE_AREA)
    expect(lines.join('\n')).not.toContain(SVG)
  })

  it('fails without a peer that a copied component imports', async () => {
    await project([], [])
    await copied(`import { SafeAreaView } from '${SAFE_AREA}'\n`)
    const { lines, failed } = await doctor()

    expect(failed).toBe(true)
    expect(lines.join('\n')).toContain(`${SAFE_AREA} is not installed`)
    expect(lines.join('\n')).not.toContain(SVG)
  })
})

describe('doctor, the versions of the packages that release together', () => {
  const GUIDE = 'https://rootnative.org/ui/upgrade-0-3/'
  const MISMATCH = "[fail] The Root Native UI packages don't fit each other"

  const install = (
    name: string,
    version: string,
    peerDependencies: Record<string, string> = {},
  ) =>
    fs.outputJSON(path.join(cwd, 'node_modules', name, 'package.json'), {
      name,
      version,
      peerDependencies,
    })
  const run = async () => {
    const { lines, failed } = await doctor()
    return { text: lines.join('\n'), failed }
  }

  beforeEach(async () => {
    await project(['@rootnative/components'], [SVG, SAFE_AREA])
    await fs.outputFile(path.join(cwd, 'yarn.lock'), '')
  })

  it('fails for a new core with the old components', async () => {
    await install('@rootnative/core', '0.3.0')
    await install('@rootnative/components', '0.2.2', {
      '@rootnative/core': '~0.2.2',
    })
    const { text, failed } = await run()

    expect(failed).toBe(true)
    expect(text).toContain(MISMATCH)
    expect(text).toContain(
      '@rootnative/components@0.2.2 needs @rootnative/core ~0.2.2, but 0.3.0 is installed',
    )
    expect(text).toContain(
      'Run: yarn add @rootnative/material3@~0.3.0 @rootnative/components@~0.3.0\n',
    )
    expect(text).toContain(`Guide: ${GUIDE}`)
  })

  it('fails for an old core with the new packages', async () => {
    await install('@rootnative/material3', '0.3.0', {
      '@rootnative/core': '~0.3.0',
    })
    await install('@rootnative/components', '0.3.0', {
      '@rootnative/material3': '~0.3.0',
    })
    const { text, failed } = await run()

    expect(failed).toBe(true)
    expect(text).toContain(
      '@rootnative/material3@0.3.0 needs @rootnative/core ~0.3.0, but 0.2.2 is installed',
    )
    expect(text).toContain('Run: yarn add @rootnative/core@~0.3.0\n')
  })

  it('fails when the new components lack material3', async () => {
    await install('@rootnative/core', '0.3.0')
    await install('@rootnative/components', '0.3.0', {
      '@rootnative/material3': '~0.3.0',
    })
    const { text, failed } = await run()

    expect(failed).toBe(true)
    expect(text).toContain(
      "@rootnative/components@0.3.0 needs @rootnative/material3, and it isn't installed",
    )
    expect(text).toContain('Run: yarn add @rootnative/material3@~0.3.0\n')
    expect(text).not.toContain(`Guide: ${GUIDE}`)
  })

  it('fails for icons of another line', async () => {
    await install('@rootnative/core', '0.3.0')
    await install('@rootnative/icons', '0.2.4', {
      '@rootnative/core': '~0.2.4',
    })

    expect((await run()).text).toContain(
      'Run: yarn add @rootnative/icons@~0.3.0\n',
    )
  })

  it.each([
    ['a prerelease of the line', '0.3.0-next.0', '~0.3.0-next.0'],
    ['a later version of the line', '0.3.2', '~0.3.0'],
  ])('passes with %s', async (_, core, range) => {
    await install('@rootnative/core', core)
    await install('@rootnative/material3', '0.3.0', {
      '@rootnative/core': range,
    })
    await install('@rootnative/components', '0.3.0', {
      '@rootnative/material3': '~0.3.0',
    })
    const { text, failed } = await run()

    expect(failed).toBe(false)
    expect(text).not.toContain(MISMATCH)
  })

  it('reads no optional peer', async () => {
    await fs.outputJSON(
      path.join(cwd, 'node_modules/@rootnative/components/package.json'),
      {
        name: '@rootnative/components',
        version: '0.2.2',
        peerDependencies: { '@rootnative/icons': '~0.2.2' },
        peerDependenciesMeta: { '@rootnative/icons': { optional: true } },
      },
    )

    expect((await run()).text).not.toContain(MISMATCH)
  })
})

describe('doctor, the names that left core', () => {
  const OLD = "import { ThemeProvider, lightTheme } from '@rootnative/core'\n"
  const CREATE =
    "import { createMaterialTheme } from '@rootnative/core/create-theme'\n"

  const GUIDE = 'https://rootnative.org/ui/upgrade-0-3/'

  /** The core that deprecates the names has the internal entry. */
  const newCore = () =>
    fs.outputJSON(
      path.join(cwd, 'node_modules/@rootnative/core/package.json'),
      {
        name: '@rootnative/core',
        version: '0.2.4',
        exports: { './material': {} },
      },
    )
  /** The core that doesn't have them. */
  const coreWithout = (version = '0.3.0') =>
    fs.outputJSON(
      path.join(cwd, 'node_modules/@rootnative/core/package.json'),
      { name: '@rootnative/core', version, exports: { './portal': {} } },
    )
  const write = (file: string, source: string) =>
    fs.outputFile(path.join(cwd, file), source)
  const run = async () => {
    const { lines, failed } = await doctor()
    return { text: lines.join('\n'), failed }
  }

  it('names each one, and the package that has it now', async () => {
    const packages = ['@rootnative/components', '@rootnative/material3']
    await project(packages, [SVG, SAFE_AREA])
    await newCore()
    await write('App.tsx', OLD)
    await write('src/theme.ts', `\n${CREATE}`)
    const { text, failed } = await run()

    expect(failed).toBe(false)
    expect(text).toContain("App.tsx:1  lightTheme from '@rootnative/core'")
    expect(text).toContain('src/theme.ts:2  createMaterialTheme')
    expect(text).toContain("'@rootnative/material3/theme'")
    expect(text).toContain("'@rootnative/material3/create-theme'")
    expect(text).not.toContain('expo install')
  })

  it('names the subpath that replaces @rootnative/dynamic-color', async () => {
    await project([], [])
    await newCore()
    await copied('')
    await write(
      'src/App.tsx',
      "import { useDynamicTheme } from '@rootnative/dynamic-color'\n",
    )
    const { text } = await run()

    expect(text).toContain("useDynamicTheme from '@rootnative/dynamic-color'")
    expect(text).toContain(
      "'@rootnative/material3/dynamic-color': useDynamicTheme",
    )
    expect(text).toContain('npm install @rootnative/material3@~0.2.4')
    expect(text).not.toContain('rootnative-theme')
  })

  it('gives the install command when the project lacks the package', async () => {
    await project(['@rootnative/components'], [SVG, SAFE_AREA])
    await newCore()
    await write('App.tsx', OLD)

    expect((await run()).text).toContain(
      'npm install @rootnative/material3@~0.2.4 @rootnative/components@~0.2.4\n',
    )
  })

  it('names the theme file in a project of the copy workflow', async () => {
    await project([], [])
    await newCore()
    await copied('')
    await write('src/App.tsx', OLD)
    const { text } = await run()

    expect(text).toContain("'@/lib/rootnative-theme'")
    expect(text).toContain('npx rootnative upgrade --all')
    expect(text).not.toContain('@rootnative/material3')
  })

  it('counts the copied files, and does not list them', async () => {
    await project([], [])
    await newCore()
    await copied("import type { MaterialTheme } from '@rootnative/core'\n")
    await write(
      'src/lib/elevation.ts',
      "import type { ElevationLevel } from '@rootnative/core/material'\n",
    )
    await write(
      'src/lib/rootnative-utils.ts',
      "export { elevationStyle } from './elevation'\n",
    )
    const { text } = await run()

    expect(text).toContain('2 copied file(s)')
    expect(text).toContain('npx rootnative upgrade --all')
    expect(text).not.toContain('Thing.tsx')
    expect(text).not.toContain('Import from')
  })

  it('needs the package for createMaterialTheme in a copy project', async () => {
    await project([], [])
    await newCore()
    await copied('')
    await write('src/lib/rootnative-theme.ts', '')
    await write('src/App.tsx', CREATE)
    const { text } = await run()

    expect(text).toContain("'@rootnative/material3/create-theme'")
    expect(text).toContain('npm install @rootnative/material3@~0.2.4')
    expect(text).not.toContain('upgrade --all')
  })

  it('reads no file outside the source of the app', async () => {
    await project([], [])
    await newCore()
    for (const dir of ['node_modules/x', 'ios/x', 'dist', '.expo'])
      await write(`${dir}/index.ts`, OLD)

    expect((await run()).text).toContain('[pass] No deprecated import')
  })

  it('lists each use of the default theme, with the code to write', async () => {
    await project(
      ['@rootnative/components', '@rootnative/material3'],
      [SVG, SAFE_AREA],
    )
    await newCore()
    await write(
      'App.tsx',
      "import { ThemeProvider } from '@rootnative/core'\n<ThemeProvider>",
    )
    await write(
      'src/Home.tsx',
      "import { useTheme } from '@rootnative/core'\nuseTheme()\n\nuseTheme()",
    )
    const { text, failed } = await run()

    expect(failed).toBe(false)
    expect(text).toContain('[pass] No deprecated import')
    expect(text).toContain('App.tsx:2\n')
    expect(text).toContain('theme={lightTheme}')
    expect(text).toContain('has no type in 2 place(s) in 1 file(s)')
    expect(text).toContain('rootnative.d.ts')
    expect(text).toContain('interface Register {')
    expect(text).toContain('theme: MaterialTheme')
    expect(text).toContain('In total: 1 line(s) in 1 file(s)')
    expect(text).toContain(
      "'@rootnative/material3/theme': MaterialTheme, lightTheme",
    )
  })

  it('leaves out a provider in an app that never reads the theme', async () => {
    await project([], [])
    await newCore()
    await copied("import { useTheme } from '@rootnative/core'\n")
    await write(
      'App.tsx',
      "import { ThemeProvider } from '@rootnative/core'\n<ThemeProvider>",
    )

    expect((await run()).text).not.toContain('has no `theme`')
  })

  it('leaves out the default theme in a copied file', async () => {
    await project([], [])
    await newCore()
    await copied("import { useTheme } from '@rootnative/core'\nuseTheme()\n")

    expect((await run()).text).not.toContain('has no type')
  })

  it('gives a preview with a core that has the names only in its root', async () => {
    await project(['@rootnative/components'], [SVG, SAFE_AREA])
    await write('App.tsx', `${OLD}<ThemeProvider>`)
    await write('src/theme.ts', CREATE)
    await write(
      'src/Home.tsx',
      "import { useTheme } from '@rootnative/core'\nuseTheme()",
    )
    const { text, failed } = await run()

    expect(failed).toBe(false)
    expect(text).not.toContain('deprecated')
    expect(text).not.toMatch(/\[warn\].*(import|ThemeProvider|useTheme)/)
    expect(text).not.toContain('Run:')
    expect(text).toContain(`Before you move to it, read ${GUIDE}`)
    expect(text).toContain('[info] 2 file(s) import a name that 0.3.0 moves')
    expect(text).toContain("'@rootnative/material3/theme': lightTheme")
    expect(text).toContain('`0.3.0` removes the default theme')
    expect(text).toContain('`0.3.0` returns `BaseTheme` there')
    expect(text).toContain(
      'In total: 3 line(s) in 2 file(s), to change after the update to 0.3.0',
    )
  })

  it('passes the preview of a project with no old name', async () => {
    await project([], [])
    await write('App.tsx', "import { View } from 'react-native'\n")

    expect((await run()).text).toContain(
      '[pass] No import of a name that 0.3.0 moves',
    )
  })

  describe.each(['0.3.0-next.0', '0.3.0', '0.4.1'])('with core %s', (core) => {
    it('fails for each old import, and needs only material3', async () => {
      await project([], [])
      await coreWithout(core)
      await write('App.tsx', OLD)
      await write('src/theme.ts', CREATE)
      const { text, failed } = await run()

      expect(failed).toBe(true)
      expect(text).toContain('[fail] 2 file(s) import a name that moved')
      expect(text).toContain(
        'In total: 2 line(s) in 2 file(s), from the lists above',
      )
      expect(text).toContain("App.tsx:1  lightTheme from '@rootnative/core'")
      expect(text).toContain("'@rootnative/material3/theme': lightTheme")
      expect(text).toContain(`npm install @rootnative/material3@~${core}\n`)
      expect(text).toContain('1 issue(s) found')
      expect(text).toContain(`Guide: ${GUIDE}`)
      expect(text).not.toContain('later release')
      expect(text).not.toContain('Before you move to it')
    })
  })

  it('fails for a copied file with an old import', async () => {
    await project([], [])
    await coreWithout()
    await copied("import type { MaterialTheme } from '@rootnative/core'\n")
    const { text, failed } = await run()

    expect(failed).toBe(true)
    expect(text).toContain('[fail] 1 copied file(s)')
    expect(text).toContain('npx rootnative upgrade --all')
  })

  it('passes a project that moved, also with an untyped useTheme', async () => {
    await project(['@rootnative/material3'], [SVG, SAFE_AREA])
    await coreWithout()
    await write(
      'App.tsx',
      "import { ThemeProvider, useTheme } from '@rootnative/core'\n" +
        "import { lightTheme } from '@rootnative/material3/theme'\n" +
        '<ThemeProvider theme={lightTheme}>{useTheme().colors.primary}',
    )
    const { text, failed } = await run()

    expect(failed).toBe(false)
    expect(text).toContain('[pass] No import of a removed name')
    expect(text).toContain(
      '[info] `useTheme()` has no type in 1 place(s) in 1 file(s)',
    )
    expect(text).not.toContain('In total')
  })

  it('leaves out `useTheme()` with no type when the app registers its theme type', async () => {
    await project(['@rootnative/material3'], [SVG, SAFE_AREA])
    await coreWithout()
    await write(
      'App.tsx',
      "import { ThemeProvider, useTheme } from '@rootnative/core'\n" +
        "import { lightTheme } from '@rootnative/material3/theme'\n" +
        '<ThemeProvider theme={lightTheme}>{useTheme().colors.primary}',
    )
    await write(
      'rootnative.d.ts',
      "import type { MaterialTheme } from '@rootnative/material3/theme'\n" +
        "declare module '@rootnative/core' {\n" +
        '  interface Register {\n    theme: MaterialTheme\n  }\n}\n',
    )
    const { text, failed } = await run()

    expect(failed).toBe(false)
    expect(text).not.toContain('has no type')
  })

  it('warns about a provider with no theme when the app reads it', async () => {
    await project(['@rootnative/material3'], [SVG, SAFE_AREA])
    await coreWithout()
    await write(
      'App.tsx',
      "import { ThemeProvider } from '@rootnative/core'\n<ThemeProvider>",
    )
    await write(
      'src/Home.tsx',
      "import { useTheme } from '@rootnative/core'\nuseTheme<MaterialTheme>()",
    )
    const { text, failed } = await run()

    expect(failed).toBe(false)
    expect(text).toContain('[warn] `ThemeProvider` has no `theme`, so')
    expect(text).toContain('theme={lightTheme}')
    expect(text).toContain('Before 0.3.0, the default was this light')
  })

  it('lists the calls with no type, and keeps them out of the total', async () => {
    await project(['@rootnative/material3'], [SVG, SAFE_AREA])
    await coreWithout()
    await write('src/theme.ts', OLD)
    await write(
      'src/Home.tsx',
      "import { useTheme } from '@rootnative/core'\nuseTheme()\n",
    )
    const { text } = await run()

    expect(text).toContain('         The calls:\n           src/Home.tsx:2\n')
    expect(text).toContain(
      "In total: 1 line(s) in 1 file(s), from the lists above. The `useTheme()` calls aren't in it",
    )
  })

  it('says that the imports from the old package work, and how to remove it', async () => {
    await project(
      ['@rootnative/components', '@rootnative/material3'],
      [SVG, SAFE_AREA, '@rootnative/components', '@rootnative/material3'],
    )
    await coreWithout()
    await write(
      'App.tsx',
      "import { Button } from '@rootnative/components'\n" +
        "import { Card } from '@rootnative/components/card'\n",
    )
    const { text, failed } = await run()

    expect(failed).toBe(false)
    expect(text).toContain(
      '[info] 2 import(s) in 1 file(s) come from @rootnative/components. They work',
    )
    expect(text).toContain(`npx rootnative@${getCliVersion()} doctor --fix`)
  })

  it('prints the install command of a missing package one time', async () => {
    await project(['@rootnative/components'], [SVG, SAFE_AREA])
    await coreWithout('0.3.1')
    await fs.outputJSON(
      path.join(cwd, 'node_modules/@rootnative/components/package.json'),
      {
        name: '@rootnative/components',
        version: '0.3.1',
        peerDependencies: { '@rootnative/material3': '~0.3.1' },
      },
    )
    await write('src/theme.ts', OLD)
    await write(
      'src/Home.tsx',
      "import { useTheme } from '@rootnative/core'\nuseTheme()\n",
    )
    const { text } = await run()

    expect(
      text.split('Run: npm install @rootnative/material3@~0.3.1'),
    ).toHaveLength(2)
  })

  describe('with `--fix`', () => {
    const read = (file: string) => fs.readFile(path.join(cwd, file), 'utf-8')
    const fixed = async () => {
      const { lines, failed } = await doctor({ fix: true })
      return { text: lines.join('\n'), failed }
    }
    const USE = "import { useTheme } from '@rootnative/core'\nuseTheme()\n"

    it('moves the imports, registers the theme type, and then passes', async () => {
      await project(['@rootnative/material3'], [SVG, SAFE_AREA])
      await coreWithout('0.3.1')
      await write('src/theme.ts', OLD + CREATE)
      await write('src/Home.tsx', USE)
      const { text, failed } = await fixed()

      expect(await read('src/theme.ts')).toBe(
        "import { ThemeProvider } from '@rootnative/core'\n" +
          "import { lightTheme } from '@rootnative/material3/theme'\n" +
          "import { createMaterialTheme } from '@rootnative/material3/create-theme'\n",
      )
      expect(await read('rootnative.d.ts')).toContain(
        "import type { MaterialTheme } from '@rootnative/material3/theme'",
      )
      expect(text).toContain('`--fix` changed 1 file(s), and added')
      expect(text).toContain('         src/theme.ts\n')
      expect(text).toContain('[pass] No import of a removed name')
      expect(text).not.toContain('has no type')
      expect(failed).toBe(false)
    })

    it('adds no registration with a core that has no `Register`', async () => {
      await project(['@rootnative/material3'], [SVG, SAFE_AREA])
      await coreWithout('0.3.0')
      await write('src/Home.tsx', USE)
      const { text } = await fixed()

      expect(await fs.pathExists(path.join(cwd, 'rootnative.d.ts'))).toBe(false)
      expect(text).toContain('`--fix` found nothing to change')
      expect(text).toContain('has no type in 1 place(s)')
    })

    it('keeps a registration file that the project has', async () => {
      await project(['@rootnative/material3'], [SVG, SAFE_AREA])
      await coreWithout('0.3.1')
      await write('src/Home.tsx', USE)
      await write('rootnative.d.ts', '// mine\n')
      await fixed()

      expect(await read('rootnative.d.ts')).toBe('// mine\n')
    })

    it('names the tsconfig that leaves the new file out', async () => {
      await project(['@rootnative/material3'], [SVG, SAFE_AREA])
      await coreWithout('0.3.1')
      await write('src/Home.tsx', USE)
      await write('tsconfig.json', '{ "include": ["src"] }')

      expect((await fixed()).text).toContain(
        'Add rootnative.d.ts to `include` in tsconfig.json',
      )
    })

    it('changes the package of the components in a project without it', async () => {
      await project(['@rootnative/material3'], [SVG, SAFE_AREA])
      await coreWithout()
      await write(
        'App.tsx',
        "import { Button } from '@rootnative/components/button'\n",
      )
      const { failed } = await fixed()

      expect(await read('App.tsx')).toBe(
        "import { Button } from '@rootnative/material3/button'\n",
      )
      expect(failed).toBe(false)
    })

    it('leaves the imports of the components to a project with the package', async () => {
      const source = "import { Button } from '@rootnative/components'\n"
      await project(
        ['@rootnative/components', '@rootnative/material3'],
        [SVG, SAFE_AREA],
      )
      await coreWithout()
      await write('App.tsx', source)
      await fixed()

      expect(await read('App.tsx')).toBe(source)
    })

    it('changes no import when the new package is not installed', async () => {
      await project(['@rootnative/components'], [SVG, SAFE_AREA])
      await coreWithout()
      await write('App.tsx', OLD)
      const { text, failed } = await fixed()

      expect(await read('App.tsx')).toBe(OLD)
      expect(text).toContain(
        '`--fix` changed no import of a moved name: `@rootnative/material3` is not installed',
      )
      expect(failed).toBe(true)
    })

    it('adds no registration when the new package is not installed', async () => {
      await project(['@rootnative/components'], [SVG, SAFE_AREA])
      await coreWithout('0.3.1')
      await write('src/Home.tsx', USE)
      await fixed()

      expect(await fs.pathExists(path.join(cwd, 'rootnative.d.ts'))).toBe(false)
    })

    it('changes nothing with a core that has only the old names', async () => {
      await project(['@rootnative/components'], [SVG, SAFE_AREA])
      await write('App.tsx', OLD)
      const { text } = await fixed()

      expect(await read('App.tsx')).toBe(OLD)
      expect(text).toContain('`--fix` changed nothing')
    })

    it('leaves a copied component as it is', async () => {
      await project(['@rootnative/material3'], [SVG, SAFE_AREA])
      await coreWithout()
      await copied(OLD)
      await fixed()

      expect(await read('src/components/ui/thing/Thing.tsx')).toBe(OLD)
    })

    it('takes the names from the theme file of a project that copies components', async () => {
      await project([], [])
      await coreWithout('0.3.1')
      await copied('')
      await write('src/lib/rootnative-theme.ts', '')
      await write('src/App.tsx', OLD + USE)
      await fixed()

      expect(await read('src/App.tsx')).toContain(
        "import { lightTheme } from '@/lib/rootnative-theme'\n",
      )
      expect(await read('rootnative.d.ts')).toContain(
        "from '@/lib/rootnative-theme'",
      )
    })
  })

  describe('an import from @rootnative/components', () => {
    const IMPORTS =
      "import { Button } from '@rootnative/components'\n" +
      "import { FAB } from '@rootnative/components/fab'\n"

    it.each([
      ['0.2.4', newCore],
      ['0.3.0', coreWithout],
    ])('fails without the package, with core %s', async (_, core) => {
      await project(['@rootnative/material3'], [SVG, SAFE_AREA])
      await core()
      await write('App.tsx', IMPORTS)
      await write('src/Home.tsx', `\n${IMPORTS}`)
      const { text, failed } = await run()

      expect(failed).toBe(true)
      expect(text).toContain('[fail] 2 file(s) import from')
      expect(text).toContain('         App.tsx:1, 2\n')
      expect(text).toContain(
        'In total: 4 line(s) in 2 file(s), from the lists above',
      )
      expect(text).toContain('         src/Home.tsx:2, 3\n')
      expect(text).toContain("with '@rootnative/material3' in each import")
      expect(text).toContain(`Guide: ${GUIDE}`)
      expect(text).toContain('1 issue(s) found')
      expect(text).not.toContain('Run:')
    })

    it('gives the install command when material3 is missing too', async () => {
      await project([], [])
      await coreWithout()
      await write('App.tsx', IMPORTS)

      expect((await run()).text).toContain(
        'npm install @rootnative/material3@~0.3.0\n',
      )
    })

    it.each([
      ['package.json has', ['@rootnative/components'], []],
      ['node_modules has', [], ['@rootnative/components']],
    ])('is fine when %s the package', async (_, deps, installed) => {
      await project(
        ['@rootnative/material3', ...deps],
        [SVG, SAFE_AREA, ...installed],
      )
      await coreWithout()
      await write('App.tsx', IMPORTS)
      const { text, failed } = await run()

      expect(failed).toBe(false)
      expect(text).not.toContain('import from @rootnative/components')
    })
  })

  describe('a copy from a CLI that is older than the registry', () => {
    const STALE = "import type { MaterialTheme } from '../theme'\n"

    it('fails, and gives the version of the CLI that repairs it', async () => {
      await project([], [])
      await coreWithout()
      await copied(STALE)
      const { text, failed } = await run()

      expect(failed).toBe(true)
      expect(text).toContain("imports '../theme'")
      expect(text).toContain(`npx rootnative@${getCliVersion()} upgrade --all`)
    })

    it('is fine when the project has a theme folder there', async () => {
      await project([], [])
      await coreWithout()
      await copied(STALE)
      await write('src/components/ui/theme/index.ts', '')

      expect((await run()).failed).toBe(false)
    })
  })
})
