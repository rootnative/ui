import path from 'node:path'
import { execa } from 'execa'
import fs from 'fs-extra'
import { resolveAliasPath } from './config'
import {
  getInstalledPackage,
  getProjectDeps,
  getProjectReactNative,
} from './core-version'
import { formatCommand, getInstallCommands } from './detector'
import {
  INERTIA,
  inertiaRangeOf,
  isRootNativePackage,
  rangeForReactNative,
} from './inertia'
import { createSpinner, logger } from './logger'
import { fetchFileContent, fetchUtilsRegistry } from './registry'
import { getComponentNames } from './resolver'
import {
  readThemeFile,
  warnAboutMissingNames,
  writeThemeFile,
} from './theme-file'
import { transformImports, transformUtilImports } from './transform'
import type {
  ProjectInfo,
  RootNativeConfig,
  ResolutionResult,
  UtilsRegistry,
} from './types'
import { buildUtilsBarrel, missingExports } from './utils-barrel'

interface InstallOptions {
  config: RootNativeConfig
  cwd: string
  resolution: ResolutionResult
  project: Pick<ProjectInfo, 'type' | 'packageManager'>
  force: boolean
}

/**
 * Copies the components and the utilities, and installs the npm packages that
 * the project lacks. Gives false when the packages didn't install: the files
 * are in the project, but they can't run yet.
 */
export async function installComponents(
  options: InstallOptions,
): Promise<boolean> {
  const { config, cwd, resolution, project, force } = options

  const componentsDir = resolveAliasPath(config.aliases.components, cwd)
  const libDir = resolveAliasPath(config.aliases.lib, cwd)
  const allComponentNames = getComponentNames(resolution)

  // 1. Copy utility files
  const spinner = createSpinner('Copying utility files...')
  spinner.start()

  const utilsRegistry = await fetchUtilsRegistry(config)
  const kept = await copyUtilFiles(
    config,
    resolution,
    utilsRegistry,
    libDir,
    force,
  )
  const copied = resolution.utils.filter((name) => !(name in kept))
  await generateBarrel(copied, utilsRegistry, libDir)

  spinner.succeed('Utility files copied')

  for (const [name, source] of Object.entries(kept)) {
    const entry = utilsRegistry[name]
    const file = path.relative(
      cwd,
      path.join(libDir, path.basename(entry.file)),
    )
    logger.warn(
      `${file} differs from the registry, keeping it (use --force to overwrite)`,
    )

    const missing = missingExports(source, entry)
    if (missing.length > 0) {
      logger.warn(
        `${file} doesn't export ${missing.join(', ')}. A component that imports one of them doesn't work.`,
      )
    }
  }

  if (resolution.theme) {
    const theme = await readThemeFile(config, resolution.theme, libDir)
    await writeThemeFile(theme)
    if (theme.newContent !== null) {
      logger.success(
        `Created ${path.relative(cwd, theme.path)}, the theme of this project`,
      )
    }
    warnAboutMissingNames(theme, cwd)
  }

  // 2. Copy component files
  for (const { entry } of resolution.components) {
    const componentDir = path.join(componentsDir, entry.name)
    const exists = await fs.pathExists(componentDir)

    if (exists && !force) {
      logger.warn(
        `${entry.name} already exists, skipping (use --force to overwrite)`,
      )
      continue
    }

    const compSpinner = createSpinner(`Adding ${entry.name}...`)
    compSpinner.start()

    await fs.ensureDir(componentDir)

    for (const filePath of entry.files) {
      const content = await fetchFileContent(config, filePath)
      const fileName = path.basename(filePath)

      const transformed = transformImports(content, {
        config,
        componentName: entry.name,
        installedComponents: allComponentNames,
        themeFile: entry.theme,
      })

      await fs.writeFile(
        path.join(componentDir, fileName),
        transformed,
        'utf-8',
      )
    }

    compSpinner.succeed(`Added ${entry.name}`)
  }

  // 3. Install npm dependencies
  const depsToInstall = collectDepsToInstall(resolution, cwd)

  if (Object.keys(depsToInstall).length > 0) {
    const commands = getInstallCommands(project, depsToInstall)

    logger.break()
    logger.info('Installing dependencies...')
    logger.break()

    try {
      for (const [file = '', ...args] of commands) {
        await execa(file, args, { cwd, stdio: 'inherit' })
      }
      logger.break()
      logger.success('Dependencies installed')
    } catch {
      logger.break()
      logger.error('Failed to install dependencies')
      for (const command of commands) {
        logger.error(`Run manually: ${formatCommand(command)}`)
      }
      return false
    }
  }
  return true
}

const withLf = (text: string) => text.replace(/\r\n/g, '\n')

/**
 * Writes the utils of this run, and returns the source of each one it kept, by
 * util name. A local file that differs can hold an edit, or be a file of the
 * app with the same name, so only `force` replaces it.
 */
async function copyUtilFiles(
  config: RootNativeConfig,
  resolution: ResolutionResult,
  utilsRegistry: UtilsRegistry,
  libDir: string,
  force: boolean,
): Promise<Record<string, string>> {
  await fs.ensureDir(libDir)
  const kept: Record<string, string> = {}

  for (const utilName of resolution.utils) {
    const utilEntry = utilsRegistry[utilName]
    if (!utilEntry) continue

    const content = transformUtilImports(
      await fetchFileContent(config, utilEntry.file),
      resolution.theme,
    )
    const file = path.join(libDir, path.basename(utilEntry.file))

    if (!force && (await fs.pathExists(file))) {
      const local = await fs.readFile(file, 'utf-8')
      if (withLf(local) !== withLf(content)) kept[utilName] = local
      continue
    }

    await fs.writeFile(file, content, 'utf-8')
  }

  return kept
}

async function generateBarrel(
  utilNames: string[],
  utilsRegistry: UtilsRegistry,
  libDir: string,
): Promise<void> {
  const barrelContent = await buildUtilsBarrel(libDir, utilNames, utilsRegistry)

  await fs.writeFile(
    path.join(libDir, 'rootnative-utils.ts'),
    barrelContent,
    'utf-8',
  )
}

/** The packages that the project doesn't have yet, each with its range. */
function collectDepsToInstall(
  resolution: ResolutionResult,
  cwd: string,
): Record<string, string> {
  const existing = getProjectDeps(cwd)
  const core = getInstalledPackage(cwd, '@rootnative/core')
  const reactNative = getProjectReactNative(cwd)
  const deps: Record<string, string> = {}

  for (const [name, range] of Object.entries(resolution.npmDependencies)) {
    if (existing[name]) continue
    if (isRootNativePackage(name)) {
      // The registry names only the lowest inertia. The installed core knows
      // the line that it works with.
      deps[name] = (name === INERTIA && core && inertiaRangeOf(core)) || range
      continue
    }
    deps[name] = rangeForReactNative(
      range,
      core?.peerDependencies?.['react-native'],
      reactNative,
    )
  }
  return deps
}
