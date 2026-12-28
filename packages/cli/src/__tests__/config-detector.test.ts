import os from 'node:os'
import path from 'node:path'
import fs from 'fs-extra'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  readConfig,
  writeConfig,
  configExists,
  resolveAliasPath,
  DEFAULT_CONFIG,
} from '../lib/config'
import {
  detectProject,
  getInstallCommand,
  getPeerInstallCommand,
} from '../lib/detector'

// Create a temp directory for each test
let tmpDir: string

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-test-'))
})

afterEach(async () => {
  await fs.remove(tmpDir)
})

describe('config', () => {
  describe('configExists', () => {
    it('returns false when no config file', async () => {
      expect(await configExists(tmpDir)).toBe(false)
    })

    it('returns true when config file exists', async () => {
      await fs.writeJSON(path.join(tmpDir, 'rootnative.json'), DEFAULT_CONFIG)
      expect(await configExists(tmpDir)).toBe(true)
    })
  })

  describe('writeConfig / readConfig', () => {
    it('writes and reads config correctly', async () => {
      await writeConfig(tmpDir, DEFAULT_CONFIG)

      const config = await readConfig(tmpDir)
      expect(config.aliases.components).toBe('@/components/ui')
      expect(config.aliases.lib).toBe('@/lib')
      expect(config.registryUrl).toBe(
        'https://raw.githubusercontent.com/rootnative/ui',
      )
    })

    it('throws when config does not exist', async () => {
      await expect(readConfig(tmpDir)).rejects.toThrow(
        'rootnative.json not found',
      )
    })
  })

  describe('resolveAliasPath', () => {
    // The cases with a tsconfig are in tsconfig-paths.test.ts.
    it.each([
      ['@/components/ui', 'src/components/ui'],
      ['~/components/ui', 'src/components/ui'],
      ['components/ui', 'components/ui'],
      ['src/components/ui', 'src/components/ui'],
      ['./components/ui', 'components/ui'],
      ['../shared/ui', '../shared/ui'],
    ])('resolves %s to %s with no tsconfig', (alias, dir) => {
      expect(resolveAliasPath(alias, '/project')).toBe(
        path.resolve('/project', dir),
      )
    })
  })
})

describe('detector', () => {
  describe('detectProject', () => {
    it('detects expo project', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { expo: '~54.0.0', 'react-native': '0.81.5' },
      })

      const info = await detectProject(tmpDir)
      expect(info.type).toBe('expo')
    })

    it('detects bare react-native project', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { 'react-native': '0.81.5' },
      })

      const info = await detectProject(tmpDir)
      expect(info.type).toBe('react-native')
    })

    it('returns unknown for non-RN project', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { express: '^4.0.0' },
      })

      const info = await detectProject(tmpDir)
      expect(info.type).toBe('unknown')
    })

    it('returns unknown when no package.json', async () => {
      const info = await detectProject(tmpDir)
      expect(info.type).toBe('unknown')
    })

    it('detects pnpm package manager', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { expo: '~54.0.0' },
      })
      await fs.writeFile(path.join(tmpDir, 'pnpm-lock.yaml'), '')

      const info = await detectProject(tmpDir)
      expect(info.packageManager).toBe('pnpm')
    })

    it('detects yarn package manager', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { expo: '~54.0.0' },
      })
      await fs.writeFile(path.join(tmpDir, 'yarn.lock'), '')

      const info = await detectProject(tmpDir)
      expect(info.packageManager).toBe('yarn')
    })

    it('detects bun package manager', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { expo: '~54.0.0' },
      })
      await fs.writeFile(path.join(tmpDir, 'bun.lockb'), '')

      const info = await detectProject(tmpDir)
      expect(info.packageManager).toBe('bun')
    })

    it('defaults to npm when no lockfile', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { expo: '~54.0.0' },
      })

      const info = await detectProject(tmpDir)
      expect(info.packageManager).toBe('npm')
    })

    it('detects TypeScript', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { expo: '~54.0.0' },
      })
      await fs.writeJSON(path.join(tmpDir, 'tsconfig.json'), {
        compilerOptions: {},
      })

      const info = await detectProject(tmpDir)
      expect(info.hasTypeScript).toBe(true)
    })

    it('detects no TypeScript', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { expo: '~54.0.0' },
      })

      const info = await detectProject(tmpDir)
      expect(info.hasTypeScript).toBe(false)
    })

    it('detects tsconfig path aliases', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { expo: '~54.0.0' },
      })
      await fs.writeJSON(path.join(tmpDir, 'tsconfig.json'), {
        compilerOptions: {
          paths: { '@/*': ['./src/*'] },
        },
      })

      const info = await detectProject(tmpDir)
      expect(info.aliases).toEqual({ '@': 'src' })
    })

    it('detects aliases in a tsconfig that also has comments and globs', async () => {
      // The comment stripper used to be a regex, which read the `/*` inside a
      // glob like `"**/*.ts"` as a block-comment opener and deleted through to
      // the next `*/`. With `paths` ahead of `include` — the order `init` now
      // writes — that spans the paths block and leaves invalid JSON, so
      // `detectAliases` swallowed the parse error and reported no aliases at
      // all. An Expo tsconfig has both a comment and a glob.
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { expo: '~54.0.0' },
      })
      await fs.writeFile(
        path.join(tmpDir, 'tsconfig.json'),
        `{
  // https://docs.expo.dev/guides/typescript/
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["**/*.ts", "**/*.tsx"]
}`,
      )

      const info = await detectProject(tmpDir)
      expect(info.aliases).toEqual({ '@': 'src' })
    })

    it('detects src directory', async () => {
      await fs.writeJSON(path.join(tmpDir, 'package.json'), {
        dependencies: { expo: '~54.0.0' },
      })
      await fs.mkdir(path.join(tmpDir, 'src'))

      const info = await detectProject(tmpDir)
      expect(info.srcDir).toBe('src')
    })
  })

  describe('getInstallCommand', () => {
    it('generates npm install command', () => {
      expect(getInstallCommand('npm', ['@rootnative/core'])).toBe(
        'npm install @rootnative/core',
      )
    })

    it('generates pnpm add command', () => {
      expect(getInstallCommand('pnpm', ['@rootnative/core'])).toBe(
        'pnpm add @rootnative/core',
      )
    })

    it('generates yarn add command', () => {
      expect(getInstallCommand('yarn', ['@rootnative/core'])).toBe(
        'yarn add @rootnative/core',
      )
    })

    it('generates bun add command', () => {
      expect(getInstallCommand('bun', ['@rootnative/core'])).toBe(
        'bun add @rootnative/core',
      )
    })

    it('joins multiple packages', () => {
      expect(
        getInstallCommand('npm', [
          '@rootnative/core',
          'react-native-safe-area-context',
        ]),
      ).toBe('npm install @rootnative/core react-native-safe-area-context')
    })
  })

  describe('getPeerInstallCommand', () => {
    it('uses expo install in an Expo project, whatever the package manager', () => {
      expect(
        getPeerInstallCommand({ type: 'expo', packageManager: 'pnpm' }, [
          'react-native-svg',
        ]),
      ).toBe('npx expo install react-native-svg')
    })

    it('uses the package manager in a React Native project without Expo', () => {
      expect(
        getPeerInstallCommand(
          { type: 'react-native', packageManager: 'yarn' },
          ['react-native-svg'],
        ),
      ).toBe('yarn add react-native-svg')
    })

    it('uses the package manager when the project type is unknown', () => {
      expect(
        getPeerInstallCommand({ type: 'unknown', packageManager: 'npm' }, [
          'react-native-svg',
        ]),
      ).toBe('npm install react-native-svg')
    })
  })
})
