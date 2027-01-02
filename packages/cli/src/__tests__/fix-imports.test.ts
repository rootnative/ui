import { describe, expect, it } from 'vitest'
import { fixImports, themeRegistration } from '../lib/fix-imports'
import type { FixOptions } from '../lib/fix-imports'

const THEME = '@rootnative/material3/theme'

const options: FixOptions = {
  homeOf: (_, from) =>
    from.endsWith('/create-theme')
      ? '@rootnative/material3/create-theme'
      : from.endsWith('/dynamic-color')
        ? '@rootnative/material3/dynamic-color'
        : THEME,
  moveNames: true,
  moveComponents: false,
}

const fix = (source: string, change: Partial<FixOptions> = {}) =>
  fixImports(source, { ...options, ...change })

describe('fixImports, a name that moved out of core', () => {
  it('moves a whole statement', () => {
    expect(
      fix("import { lightTheme, darkTheme } from '@rootnative/core'\n"),
    ).toBe(`import { lightTheme, darkTheme } from '${THEME}'\n`)
  })

  it('keeps the names that stay in core', () => {
    expect(
      fix(
        "import { ThemeProvider, lightTheme, useTheme } from '@rootnative/core'\n",
      ),
    ).toBe(
      "import { ThemeProvider, useTheme } from '@rootnative/core'\n" +
        `import { lightTheme } from '${THEME}'\n`,
    )
  })

  it('keeps a type, an alias, the quotes, the semicolon and the indent', () => {
    expect(
      fix(
        ' import { ThemeProvider, type Shape as S, darkTheme as d } from "@rootnative/core";\n',
      ),
    ).toBe(
      ' import { ThemeProvider } from "@rootnative/core";\n' +
        ` import { type Shape as S, darkTheme as d } from "${THEME}";\n`,
    )
  })

  it('writes `import type` for a list of types only', () => {
    expect(
      fix(
        "import { ThemeProvider, type MaterialTheme } from '@rootnative/core'\n",
      ),
    ).toBe(
      "import { ThemeProvider } from '@rootnative/core'\n" +
        `import type { MaterialTheme } from '${THEME}'\n`,
    )
    expect(
      fix("import type { MaterialTheme, BaseTheme } from '@rootnative/core'\n"),
    ).toBe(
      "import type { BaseTheme } from '@rootnative/core'\n" +
        `import type { MaterialTheme } from '${THEME}'\n`,
    )
  })

  it('reads a list on more than one line, and breaks a long statement', () => {
    const names = [
      'applyRoundness',
      'darkTheme',
      'defaultTopAppBarTokens',
      'lightTheme',
    ]
    expect(
      fix(
        `import {\n  ThemeProvider,\n  ${names.join(',\n  ')},\n} from '@rootnative/core'\n`,
      ),
    ).toBe(
      "import { ThemeProvider } from '@rootnative/core'\n" +
        `import {\n  ${names.join(',\n  ')},\n} from '${THEME}'\n`,
    )
  })

  it('moves each name of a module that is gone', () => {
    expect(
      fix(
        "import { createMaterialTheme } from '@rootnative/core/create-theme'\n" +
          "import { useDynamicTheme } from '@rootnative/dynamic-color'\n",
      ),
    ).toBe(
      "import { createMaterialTheme } from '@rootnative/material3/create-theme'\n" +
        "import { useDynamicTheme } from '@rootnative/material3/dynamic-color'\n",
    )
  })

  it('moves an export, and keeps a default import', () => {
    expect(fix("export { lightTheme } from '@rootnative/core'\n")).toBe(
      `export { lightTheme } from '${THEME}'\n`,
    )
    expect(fix("import core, { lightTheme } from '@rootnative/core'\n")).toBe(
      "import core from '@rootnative/core'\n" +
        `import { lightTheme } from '${THEME}'\n`,
    )
  })

  it.each([
    "import { ThemeProvider, useTheme } from '@rootnative/core'\n",
    "import { lightTheme } from '@rootnative/material3/theme'\n",
    "// import { lightTheme } from '@rootnative/core'\n",
    "/*\nimport { lightTheme } from '@rootnative/core'\n*/\n",
    "import {\n  lightTheme, // the default\n} from '@rootnative/core'\n",
    'const text = "import { lightTheme } from \'@rootnative/core\'"\n',
  ])('leaves %j as it is', (source) => {
    expect(fix(source)).toBe(source)
  })

  it('changes nothing with `moveNames` off', () => {
    const source = "import { lightTheme } from '@rootnative/core'\n"

    expect(fix(source, { moveNames: false })).toBe(source)
  })
})

describe('fixImports, the old package of the components', () => {
  const source =
    "import { Button } from '@rootnative/components'\n" +
    "import { Card, type CardProps } from '@rootnative/components/card'\n" +
    "import { x } from '@rootnative/components-extra'\n"

  it('changes the package, and keeps each subpath', () => {
    expect(fix(source, { moveComponents: true })).toBe(
      "import { Button } from '@rootnative/material3'\n" +
        "import { Card, type CardProps } from '@rootnative/material3/card'\n" +
        "import { x } from '@rootnative/components-extra'\n",
    )
  })

  it('leaves it to a project that has the package', () => {
    expect(fix(source)).toBe(source)
  })

  it('changes each other form of an import, and no other text', () => {
    const other =
      "import version from '@rootnative/components/package.json'\n" +
      "import * as ui from '@rootnative/components'\n" +
      "import '@rootnative/components'\n" +
      "export * from '@rootnative/components/card'\n" +
      "const { Button } = require('@rootnative/components')\n" +
      "const card = await import('@rootnative/components/card')\n" +
      'jest.mock("@rootnative/components/button", () => ({}))\n' +
      "// import x from '@rootnative/components'\n" +
      "const row = { name: '@rootnative/components' }\n"

    expect(fix(other, { moveComponents: true })).toBe(
      "import version from '@rootnative/material3/package.json'\n" +
        "import * as ui from '@rootnative/material3'\n" +
        "import '@rootnative/material3'\n" +
        "export * from '@rootnative/material3/card'\n" +
        "const { Button } = require('@rootnative/material3')\n" +
        "const card = await import('@rootnative/material3/card')\n" +
        'jest.mock("@rootnative/material3/button", () => ({}))\n' +
        "// import x from '@rootnative/components'\n" +
        "const row = { name: '@rootnative/components' }\n",
    )
    expect(fix(other)).toBe(other)
  })
})

describe('themeRegistration', () => {
  it('registers `MaterialTheme` from the given module', () => {
    const text = themeRegistration('@/lib/rootnative-theme')

    expect(text).toContain(
      "import type { MaterialTheme } from '@/lib/rootnative-theme'",
    )
    expect(text).toContain("declare module '@rootnative/core' {")
    expect(text).toContain('    theme: MaterialTheme')
  })
})
