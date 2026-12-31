import os from 'node:os'
import path from 'node:path'
import fs from 'fs-extra'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { doctorCommand } from '../commands/doctor'
import { DEFAULT_CONFIG } from '../lib/config'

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
async function doctor() {
  await doctorCommand(cwd)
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

describe('doctor, the imports that core deprecates', () => {
  const OLD = "import { ThemeProvider, lightTheme } from '@rootnative/core'\n"
  const CREATE =
    "import { createMaterialTheme } from '@rootnative/core/create-theme'\n"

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
    expect(text).toContain('expo install @rootnative/material3')
    expect(text).not.toContain('rootnative-theme')
  })

  it('gives the install command when the project lacks the package', async () => {
    await project(['@rootnative/components'], [SVG, SAFE_AREA])
    await newCore()
    await write('App.tsx', OLD)

    expect((await run()).text).toContain(
      'npx expo install @rootnative/material3 @rootnative/components',
    )
  })

  it('names the theme file in a project of the copy workflow', async () => {
    await project([], [])
    await newCore()
    await copied('')
    await write('src/App.tsx', OLD)
    const { text } = await run()

    expect(text).toContain("'@/lib/rootnative-theme'")
    expect(text).toContain('npx rootnative update --all')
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
    expect(text).toContain('npx rootnative update --all')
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
    expect(text).toContain('expo install @rootnative/material3')
    expect(text).not.toContain('update --all')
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
    expect(text).toContain('src/Home.tsx:2, 4\n')
    expect(text).toContain('useTheme<MaterialTheme>()')
    expect(text).toContain(
      "'@rootnative/material3/theme': MaterialTheme, lightTheme",
    )
  })

  it('leaves out the default theme in a copied file', async () => {
    await project([], [])
    await newCore()
    await copied("import { useTheme } from '@rootnative/core'\nuseTheme()\n")

    expect((await run()).text).not.toContain('has no type')
  })

  it('says nothing with a core that has the names only in its root', async () => {
    await project([], [])
    await write('App.tsx', OLD)

    expect((await run()).text).not.toContain('deprecated')
  })
})
