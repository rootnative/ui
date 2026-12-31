import path from 'node:path'
import fs from 'fs-extra'
import { logger } from './logger'
import { fetchFileContent, registryFileUrl } from './registry'
import type { RootNativeConfig } from './types'
import { exportsName } from './utils-barrel'

/**
 * The theme file of a project. The CLI writes it only when the project has
 * none, also with `--force`: people put their brand colors in it.
 */
export interface ThemeFile {
  /** Where the project has it, as an absolute path. */
  path: string
  /** The source to write. Null when the project has the file already. */
  newContent: string | null
  /** The registry has another content now. */
  differs: boolean
  /** The names of the registry that the file of the project doesn't export. */
  missing: string[]
  /** The registry's version, for a comparison by hand. */
  url: string
}

export async function readThemeFile(
  config: RootNativeConfig,
  themeFile: string,
  libDir: string,
): Promise<ThemeFile> {
  const file = path.join(libDir, path.posix.basename(themeFile))
  const url = registryFileUrl(config, themeFile)
  const content = await fetchFileContent(config, themeFile)

  if (!(await fs.pathExists(file))) {
    return { path: file, newContent: content, differs: false, missing: [], url }
  }

  const local = (await fs.readFile(file, 'utf-8')).replace(/\r\n/g, '\n')
  const names = [
    ...content.matchAll(/^export (?:const|function|interface|type) (\w+)/gm),
  ].map((match) => match[1] ?? '')
  return {
    path: file,
    newContent: null,
    differs: local !== content,
    missing: names.filter((name) => !exportsName(local, name)),
    url,
  }
}

export async function writeThemeFile(theme: ThemeFile): Promise<void> {
  if (theme.newContent !== null) {
    await fs.outputFile(theme.path, theme.newContent, 'utf-8')
  }
}

/** Tells about a name that the components can need and the file lacks. */
export function warnAboutMissingNames(theme: ThemeFile, cwd: string): void {
  if (theme.missing.length === 0) return
  logger.warn(
    `${path.relative(cwd, theme.path)} doesn't export ${theme.missing.join(', ')}. ` +
      `A component that imports one of them doesn't work. Copy it from ${theme.url}`,
  )
}
