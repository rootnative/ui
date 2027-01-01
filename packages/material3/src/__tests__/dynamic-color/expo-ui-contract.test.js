import { readdirSync, readFileSync } from 'fs'
import { dirname, join } from 'path'
import { SYSTEM_ROLE_NAMES } from '../../dynamic-color/mapColors'

// `systemColors.ts` reads the native module of `@expo/ui` by its name, not
// through the JS entry of that package, so no type check sees a rename there.
// This file reads the Kotlin source of the installed `@expo/ui` in its place.
// CI runs it on each supported Expo SDK. It's JavaScript, because the types of
// Node in this package give the workspace a second copy of `@rootnative/inertia`.

const androidSource = join(
  dirname(require.resolve('@expo/ui/package.json')),
  'android',
  'src',
)

function kotlinFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return kotlinFiles(path)
    return entry.name.endsWith('.kt') ? [path] : []
  })
}

const kotlin = kotlinFiles(androidSource)
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n')

describe('the native module of the installed @expo/ui', () => {
  it('has the name ExpoUI', () => {
    expect(kotlin).toContain('Name("ExpoUI")')
  })

  it('has the getMaterialColors function, with a light and a dark scheme', () => {
    expect(kotlin).toContain('Function("getMaterialColors")')
    expect(kotlin).toMatch(/@Field val scheme: ExpoColorScheme\?/)
    expect(kotlin).toContain('LIGHT("light")')
    expect(kotlin).toContain('DARK("dark")')
  })

  it('gives each color as #RRGGBBAA', () => {
    expect(kotlin).toContain('"#%08X"')
  })

  it('gives the roles that mapColors reads', () => {
    const roles = Array.from(
      kotlin.matchAll(/"(\w+)" to \w+\.toRgbaHex\(\)/g),
      (match) => match[1],
    )

    expect(roles.sort()).toEqual([...SYSTEM_ROLE_NAMES].sort())
  })
})
