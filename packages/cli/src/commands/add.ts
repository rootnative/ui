import path from 'node:path'
import chalk from 'chalk'
import prompts from 'prompts'
import { readConfig } from '../lib/config'
import { detectProject } from '../lib/detector'
import { installComponents } from '../lib/installer'
import { createSpinner, logger } from '../lib/logger'
import { fetchRegistryIndex } from '../lib/registry'
import { getComponentNames, resolveComponents } from '../lib/resolver'
import type { PackageManager } from '../lib/types'

interface AddOptions {
  force: boolean
  dryRun: boolean
  yes?: boolean
  packageManager?: PackageManager
}

export async function addCommand(
  componentNames: string[],
  cwd: string,
  options: AddOptions,
): Promise<void> {
  logger.break()

  // Load config
  const config = await readConfig(cwd)

  // Validate component names against registry
  const spinner = createSpinner('Fetching component registry...')
  spinner.start()

  const registryIndex = await fetchRegistryIndex(config)
  spinner.succeed('Registry loaded')

  const availableNames = registryIndex.components.map((c) => c.name)
  const invalid = componentNames.filter(
    (name) => !availableNames.includes(name),
  )

  if (invalid.length > 0) {
    logger.error(
      `Unknown component(s): ${invalid.map((n) => chalk.bold(n)).join(', ')}`,
    )
    logger.info(`Available: ${availableNames.join(', ')}`)
    process.exit(1)
  }

  // Resolve dependency graph
  const resolveSpinner = createSpinner('Resolving dependencies...')
  resolveSpinner.start()

  const resolution = await resolveComponents(config, componentNames)
  resolveSpinner.succeed('Dependencies resolved')

  // Show plan
  const allNames = getComponentNames(resolution)

  logger.break()
  console.log(chalk.bold('Components to add:'))
  for (const { entry, isDirectRequest } of resolution.components) {
    const suffix = isDirectRequest ? '' : chalk.dim(` (dependency)`)
    console.log(`  ${chalk.green('+')} ${entry.name}${suffix}`)
  }

  if (resolution.utils.length > 0) {
    logger.break()
    console.log(chalk.bold('Utilities to copy:'))
    // Read the file name from the registry rather than appending `.ts`:
    // `render-icon` installs as `render-icon.tsx`. Fall back to the bare name
    // for a util the registry does not describe, so the plan never claims an
    // extension it did not read.
    const fileNames = resolution.utils.map(
      (u) => resolution.utilFileNames[u] ?? u,
    )
    console.log(`  ${fileNames.join(', ')}`)
  }

  if (resolution.theme) {
    logger.break()
    console.log(chalk.bold('Theme file, if you have none yet:'))
    console.log(`  ${path.posix.basename(resolution.theme)}`)
  }

  const npmDeps = Object.keys(resolution.npmDependencies)
  const optionalDeps = Object.keys(resolution.optionalNpmDependencies)

  if (npmDeps.length > 0 || optionalDeps.length > 0) {
    logger.break()
    console.log(chalk.bold('npm packages:'))
    for (const pkg of npmDeps) {
      console.log(`  ${chalk.green('+')} ${pkg}`)
    }
    for (const pkg of optionalDeps) {
      console.log(`  ${chalk.green('+')} ${pkg} ${chalk.dim('(optional)')}`)
    }
  }

  logger.break()

  if (options.dryRun) {
    logger.info('Dry run complete. No files were written.')
    return
  }

  // Confirm. `create` and `init` both take `--yes`; without it here, scripted
  // use had to pipe `yes` into the process.
  if (!options.yes) {
    const { proceed } = await prompts({
      type: 'confirm',
      name: 'proceed',
      message: 'Proceed with installation?',
      initial: true,
    })

    if (!proceed) {
      logger.info('Cancelled.')
      return
    }
  }

  // Detect package manager
  const project = await detectProject(cwd)
  const packageManager = options.packageManager ?? project.packageManager

  // Install
  const isComplete = await installComponents({
    config,
    cwd,
    resolution,
    project: { type: project.type, packageManager },
    force: options.force,
  })

  logger.break()
  const added = `${allNames.length} component(s): ${allNames.join(', ')}`
  if (isComplete) {
    logger.success(`Added ${added}`)
  } else {
    logger.warn(
      `Copied ${added}. Install the npm packages before you use them.`,
    )
    process.exitCode = 1
  }
  logger.break()
}
