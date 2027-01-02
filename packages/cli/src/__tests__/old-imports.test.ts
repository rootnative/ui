import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'fs-extra'
import { describe, expect, it } from 'vitest'
import {
  OLD_THEME_NAMES,
  componentImportsIn,
  defaultThemeUsesIn,
  findOldImports,
  oldImportsIn,
  registersThemeIn,
} from '../lib/old-imports'

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../..',
)

const namesIn = (source: string) =>
  oldImportsIn(source, 'App.tsx').flatMap(({ names }) => names)

describe('OLD_THEME_NAMES', () => {
  it('has the names of the theme entry of material3, and core has none', async () => {
    const surface = await fs.readJSON(path.join(REPO, 'api-surface.json'))
    const { exports: core, subpaths } = surface['@rootnative/core']
    const { exports: material3 } = surface['@rootnative/material3']

    expect([...OLD_THEME_NAMES].sort()).toEqual(material3['./theme'])
    expect(OLD_THEME_NAMES.filter((name) => core['.'].includes(name))).toEqual(
      [],
    )
    expect(material3['./create-theme']).toEqual(['createMaterialTheme'])
    expect(subpaths).not.toContain('./create-theme')
  })

  it('needs no list for @rootnative/dynamic-color: the package is gone, and material3 has each name', async () => {
    const surface = await fs.readJSON(path.join(REPO, 'api-surface.json'))
    const { exports } = surface['@rootnative/material3']

    expect(surface['@rootnative/dynamic-color']).toBeUndefined()
    expect(exports['./dynamic-color']).toEqual([
      'SystemColorPair',
      'SystemColors',
      'getSystemColors',
      'isDynamicColorAvailable',
      'useDynamicTheme',
    ])
  })
})

describe('oldImportsIn', () => {
  it('finds the old names that the code reads from a namespace import', () => {
    const source = [
      "import * as core from '@rootnative/core'",
      "import * as colors from '@rootnative/core/create-theme'",
      '',
      'core.lightTheme.colors.primary',
      'core.useTheme()',
      'core.defaultTopAppBarTokens',
      'core.lightTheme',
      '// core.darkTheme',
      'score.applyRoundness',
      "colors.createMaterialTheme('#000')",
    ].join('\n')

    expect(oldImportsIn(source, 'App.tsx')).toEqual([
      {
        file: 'App.tsx',
        line: 1,
        names: ['defaultTopAppBarTokens', 'lightTheme'],
        from: '@rootnative/core',
      },
      {
        file: 'App.tsx',
        line: 2,
        names: ['createMaterialTheme'],
        from: '@rootnative/core/create-theme',
      },
    ])
  })

  it.each([
    "import * as core from '@rootnative/core'\ncore.useTheme()",
    "// import * as core from '@rootnative/core'\ncore.lightTheme",
    "import * as theme from '@rootnative/material3/theme'\ntheme.lightTheme",
  ])('finds no old name in %j', (source) => {
    expect(oldImportsIn(source, 'App.tsx')).toEqual([])
  })

  it('finds only the old names, with the line', () => {
    const source = [
      "import { View } from 'react-native'",
      '',
      'import {',
      '  ThemeProvider,',
      '  lightTheme as light, // the default',
      '  type MaterialTheme,',
      "} from '@rootnative/core'",
    ].join('\n')

    expect(oldImportsIn(source, 'src/App.tsx')).toEqual([
      {
        file: 'src/App.tsx',
        line: 3,
        names: ['lightTheme', 'MaterialTheme'],
        from: '@rootnative/core',
      },
    ])
  })

  it.each([
    ["import type { Colors } from '@rootnative/core'", ['Colors']],
    ['import { darkTheme } from "@rootnative/core";', ['darkTheme']],
    ["export { lightTheme } from '@rootnative/core'", ['lightTheme']],
    [
      "import { createMaterialTheme } from '@rootnative/core/create-theme'",
      ['createMaterialTheme'],
    ],
    [
      "import { useDynamicTheme } from '@rootnative/dynamic-color'",
      ['useDynamicTheme'],
    ],
    [
      "import type { MaterialTheme } from '@rootnative/core/material'",
      ['MaterialTheme'],
    ],
  ])('finds %s', (source, names) => {
    expect(namesIn(source)).toEqual(names)
  })

  it.each([
    "import { ThemeProvider, useTheme } from '@rootnative/core'",
    "import type { BaseTheme, TypographyToken } from '@rootnative/core'",
    "import { Typography } from '@rootnative/material3'",
    "import { lightTheme } from '@rootnative/material3/theme'",
    "import { Portal } from '@rootnative/core/portal'",
    "import { useDynamicTheme } from '@rootnative/material3/dynamic-color'",
    "// import { lightTheme } from '@rootnative/core'",
    " * import { lightTheme } from '@rootnative/core'",
  ])('leaves out %s', (source) => {
    expect(namesIn(source)).toEqual([])
  })
})

describe('defaultThemeUsesIn', () => {
  const IMPORT = "import { ThemeProvider, useTheme } from '@rootnative/core'\n"
  const usesIn = (code: string, file = 'App.tsx') =>
    defaultThemeUsesIn(IMPORT + code, file).map(
      ({ kind, line }) => `${kind}:${line}`,
    )

  it.each([
    ['<ThemeProvider>', ['provider:2']],
    ['<ThemeProvider iconResolver={mdiResolver}>', ['provider:2']],
    [
      '\n<ThemeProvider\n  iconResolver={(n) => <Icon theme={n} />}\n>',
      ['provider:3'],
    ],
    ['const theme = useTheme()', ['type:2']],
    [
      'const { colors } = useTheme()\nconst a = useTheme()',
      ['type:2', 'type:3'],
    ],
    ["const a = 'https://x.y'\nuseTheme().colors", ['type:3']],
  ])('finds %j', (code, uses) => {
    expect(usesIn(code)).toEqual(uses)
  })

  it.each([
    '<ThemeProvider theme={lightTheme}>',
    '<ThemeProvider\n  iconResolver={(n) => <Icon name={n} />}\n  theme={{ light, dark }}\n>',
    '<ThemeProvider {...props}>',
    'const theme = useTheme<MaterialTheme>()',
    'const theme: AppTheme = useTheme()',
    '// const theme = useTheme()',
    '/* <ThemeProvider> */',
    ' * const theme = useTheme()',
  ])('leaves out %j', (code) => {
    const isDocLine = code.startsWith(' *')
    expect(usesIn(isDocLine ? `/**\n${code}\n */` : code)).toEqual([])
  })

  it('needs the import from core, and TypeScript for the type', () => {
    const other = "import { ThemeProvider, useTheme } from './theme'\n"
    const code = '<ThemeProvider>{useTheme()}</ThemeProvider>'

    expect(defaultThemeUsesIn(other + code, 'App.tsx')).toEqual([])
    expect(usesIn(code, 'App.jsx')).toEqual(['provider:2'])
  })
})

describe('componentImportsIn', () => {
  it('finds the root and each subpath, at the first line of the import', () => {
    const source = [
      "import { useTheme } from '@rootnative/core'",
      'import {',
      '  Button,',
      '  Card,',
      "} from '@rootnative/components'",
      "import type { FABProps } from '@rootnative/components/fab'",
      "export { mdiResolver } from '@rootnative/components/mdi'",
    ].join('\n')

    expect(
      componentImportsIn(source, 'App.tsx').map(({ line }) => line),
    ).toEqual([2, 6, 7])
  })

  it.each([
    "import version from '@rootnative/components/package.json'",
    "import * as ui from '@rootnative/components'",
    "import Button, { type ButtonProps } from '@rootnative/components/button'",
    "import '@rootnative/components'",
    "export * from '@rootnative/components/card'",
    "const { Button } = require('@rootnative/components')",
    "const card = await import('@rootnative/components/card')",
    "type Props = import('@rootnative/components').ButtonProps",
    "jest.mock('@rootnative/components/button', () => ({}))",
    'vi.mock("@rootnative/components")',
  ])('finds %s', (source) => {
    expect(componentImportsIn(`\n${source}`, 'App.tsx')).toEqual([
      { file: 'App.tsx', line: 2 },
    ])
  })

  it.each([
    "import { Button } from '@rootnative/material3'",
    "import { x } from '@rootnative/components-extra'",
    "import { Button } from '@/components/ui/button'",
    "// import { Button } from '@rootnative/components'",
    "/* require('@rootnative/components') */",
    "const packages = ['@rootnative/components', '@rootnative/core']",
    "const row = { name: '@rootnative/components', from: '@rootnative/components' }",
    "screen.getByTestId('repo-@rootnative/components')",
  ])('leaves out %s', (source) => {
    expect(componentImportsIn(source, 'App.tsx')).toEqual([])
  })
})

describe('findOldImports', () => {
  it.each(['blank', 'with-router'])(
    'finds nothing in the %s template, so a new app gets no warning',
    async (name) => {
      const template = path.join(REPO, 'templates', name)

      expect(await findOldImports(template)).toEqual({
        imports: [],
        defaults: [],
        themeReaders: [name === 'blank' ? 'App.tsx' : 'app/index.tsx'],
        componentImports: [],
      })
    },
  )
})

describe('registersThemeIn', () => {
  const registration = (body: string) =>
    `declare module '@rootnative/core' {\n  interface Register {\n${body}\n  }\n}\n`

  it('finds a `theme` key in the `Register` of core', () => {
    expect(registersThemeIn(registration('    theme: MaterialTheme'))).toBe(
      true,
    )
    expect(
      registersThemeIn(
        'declare module "@rootnative/core" { interface Register { theme: AppTheme } }',
      ),
    ).toBe(true)
  })

  it('finds none in other code', () => {
    expect(registersThemeIn(registration('    other: string'))).toBe(false)
    expect(registersThemeIn(`// ${registration('theme: X')}`)).toBe(false)
    expect(
      registersThemeIn(
        "declare module 'other' { interface Register { theme: X } }",
      ),
    ).toBe(false)
    expect(registersThemeIn('interface Register { theme: X }')).toBe(false)
  })
})
