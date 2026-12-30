import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'fs-extra'
import { describe, expect, it } from 'vitest'
import { OLD_THEME_NAMES, oldImportsIn } from '../lib/old-imports'

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../..',
)

const namesIn = (source: string) =>
  oldImportsIn(source, 'App.tsx').flatMap(({ names }) => names)

describe('OLD_THEME_NAMES', () => {
  it('has each name that core deprecates', async () => {
    const surface = await fs.readJSON(path.join(REPO, 'api-surface.json'))
    const { deprecated } = surface['@rootnative/core']

    expect([...OLD_THEME_NAMES].sort()).toEqual(deprecated['.'])
    expect(deprecated['./create-theme']).toEqual(['createMaterialTheme'])
  })

  it('needs no list for @rootnative/dynamic-color: each name is old', async () => {
    const surface = await fs.readJSON(path.join(REPO, 'api-surface.json'))
    const { exports, deprecated } = surface['@rootnative/dynamic-color']

    expect(deprecated).toEqual(exports)
  })
})

describe('oldImportsIn', () => {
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
