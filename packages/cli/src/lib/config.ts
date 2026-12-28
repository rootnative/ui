import path from 'node:path'
import fs from 'fs-extra'
import { parseAliasPrefix, resolveTsconfigPath } from './tsconfig-paths'
import type { RootNativeConfig } from './types'

const CONFIG_FILE = 'rootnative.json'

export const DEFAULT_CONFIG: RootNativeConfig = {
  $schema: 'https://rootnative.org/ui/schema.json',
  aliases: {
    components: '@/components/ui',
    lib: '@/lib',
  },
  registryUrl: 'https://raw.githubusercontent.com/rootnative/ui',
  registryVersion: 'main',
}

export function getConfigPath(cwd: string): string {
  return path.resolve(cwd, CONFIG_FILE)
}

export async function configExists(cwd: string): Promise<boolean> {
  return fs.pathExists(getConfigPath(cwd))
}

export async function readConfig(cwd: string): Promise<RootNativeConfig> {
  const configPath = getConfigPath(cwd)
  const exists = await fs.pathExists(configPath)

  if (!exists) {
    throw new Error('rootnative.json not found. Run "rootnative init" first.')
  }

  const raw = await fs.readJSON(configPath)
  return raw as RootNativeConfig
}

export async function writeConfig(
  cwd: string,
  config: RootNativeConfig,
): Promise<void> {
  const configPath = getConfigPath(cwd)
  await fs.writeJSON(configPath, config, { spaces: 2 })
}

/**
 * The directory on disk of an alias such as `@/components/ui`.
 *
 * The generated imports use the alias, so the files have to go where the
 * project's tsconfig `paths` send it. With no mapping, the directory is the one
 * that `init` maps the prefix to.
 */
export function resolveAliasPath(alias: string, cwd: string): string {
  if (alias.startsWith('.') || path.isAbsolute(alias)) {
    return path.resolve(cwd, alias)
  }

  const mapped = resolveTsconfigPath(alias, cwd)
  if (mapped) return mapped

  const parsed = parseAliasPrefix(alias)
  if (!parsed) return path.resolve(cwd, alias)

  const rest = alias.slice(parsed.prefix.length + 1)
  return path.resolve(cwd, parsed.target, rest)
}
