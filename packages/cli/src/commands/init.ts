import chalk from 'chalk'
import { execa } from 'execa'
import prompts from 'prompts'
import { configExists, DEFAULT_CONFIG, writeConfig } from '../lib/config'
import {
  fetchCorePackument,
  fitsReactNative,
  getInstalledPackage,
  getProjectReactNative,
  newestFitting,
} from '../lib/core-version'
import { detectProject, getInstallCommand } from '../lib/detector'
import { ensureLlmDocsPointer } from '../lib/llm-docs'
import { createSpinner, logger } from '../lib/logger'
import { resolveRegistryVersion } from '../lib/registry-version'
import { ensureTsconfigPaths } from '../lib/tsconfig-paths'
import type { RootNativeConfig, PackageManager } from '../lib/types'

interface CoreChoice {
  /** The version to pin and install. Absent when npm gave no answer. */
  version?: string
  /** The project has this core in `node_modules` already. */
  installed: boolean
  /** Why init doesn't take `latest`. */
  message?: { warn: boolean; text: string }
}

/**
 * The core that the project has, or else the newest one whose react-native
 * peer range admits the project's react-native. After a line drops an Expo
 * SDK, `latest` doesn't install in an app on that SDK.
 */
async function chooseCore(cwd: string): Promise<CoreChoice> {
  const installed = getInstalledPackage(cwd, '@rootnative/core')
  if (installed) return { version: installed.version, installed: true }

  const packument = await fetchCorePackument()
  const latest = packument?.latest
  if (!packument || !latest) return { installed: false }

  const reactNative = getProjectReactNative(cwd)
  const latestRelease = packument.versions[latest]
  if (
    !reactNative ||
    !latestRelease ||
    fitsReactNative(latestRelease, reactNative)
  ) {
    return { version: latest, installed: false }
  }

  const range = latestRelease.peerDependencies?.['react-native']
  const fitting = newestFitting(packument, reactNative)
  if (!fitting) {
    return {
      version: latest,
      installed: false,
      message: {
        warn: true,
        text: `@rootnative/core ${latest} needs react-native ${range}, and no version admits react-native ${reactNative}. Init uses ${latest}.`,
      },
    }
  }
  return {
    version: fitting,
    installed: false,
    message: {
      warn: false,
      text: `@rootnative/core ${latest} needs react-native ${range}. This project has react-native ${reactNative}, so init uses ${fitting}, the newest version for it.`,
    },
  }
}

export interface InitOptions {
  yes?: boolean
  componentsAlias?: string
  libAlias?: string
  packageManager?: PackageManager
}

export async function initCommand(
  cwd: string,
  options: InitOptions = {},
): Promise<void> {
  logger.break()

  // Check if already initialized
  if (await configExists(cwd)) {
    if (options.yes) {
      logger.info('Overwriting existing rootnative.json')
    } else {
      const { overwrite } = await prompts({
        type: 'confirm',
        name: 'overwrite',
        message: 'rootnative.json already exists. Overwrite?',
        initial: false,
      })

      if (!overwrite) {
        logger.info('Init cancelled.')
        return
      }
    }
  }

  // Detect project
  const spinner = createSpinner('Detecting project...')
  spinner.start()
  const project = await detectProject(cwd)
  spinner.stop()

  if (project.type === 'unknown') {
    logger.error('No React Native or Expo project detected.')
    logger.info(
      'Make sure you are in a project with react-native or expo in package.json.',
    )
    process.exit(1)
  }

  logger.info(
    `Detected ${chalk.bold(project.type)} project using ${chalk.bold(project.packageManager)}`,
  )

  if (!project.hasTypeScript) {
    logger.warn(
      'TypeScript not detected. Root Native components use TypeScript.',
    )
  }

  // Determine default alias based on detected tsconfig paths
  let defaultComponentsAlias = DEFAULT_CONFIG.aliases.components
  let defaultLibAlias = DEFAULT_CONFIG.aliases.lib

  if (project.aliases?.['@']) {
    defaultComponentsAlias = '@/components/ui'
    defaultLibAlias = '@/lib'
  } else if (project.aliases?.['~']) {
    defaultComponentsAlias = '~/components/ui'
    defaultLibAlias = '~/lib'
  }

  // Resolve aliases — use explicit flags, then defaults, skip prompts with --yes
  let componentsAlias: string
  let libAlias: string

  if (options.yes) {
    componentsAlias = options.componentsAlias ?? defaultComponentsAlias
    libAlias = options.libAlias ?? defaultLibAlias
  } else {
    const answers = await prompts([
      {
        type: 'text',
        name: 'componentsAlias',
        message: 'Where should components be installed?',
        initial: options.componentsAlias ?? defaultComponentsAlias,
      },
      {
        type: 'text',
        name: 'libAlias',
        message: 'Where should utility files be placed?',
        initial: options.libAlias ?? defaultLibAlias,
      },
    ])

    if (!answers.componentsAlias || !answers.libAlias) {
      logger.info('Init cancelled.')
      return
    }

    componentsAlias = answers.componentsAlias
    libAlias = answers.libAlias
  }

  // Pin the project to a release tag rather than trunk, so `add` / `update`
  // pull reproducible component source. The tag is that of the core the
  // project has or gets: the source of a newer line can use APIs that an
  // older core doesn't export. Falls back to `main` off-network.
  const core = await chooseCore(cwd)
  if (core.message) {
    logger.break()
    if (core.message.warn) logger.warn(core.message.text)
    else logger.info(core.message.text)
  }
  const registry = await resolveRegistryVersion(core.version)

  // Write config
  const config: RootNativeConfig = {
    ...DEFAULT_CONFIG,
    registryVersion: registry.version,
    aliases: {
      components: componentsAlias,
      lib: libAlias,
    },
  }

  await writeConfig(cwd, config)
  logger.success('Created rootnative.json')

  // Never let the pin degrade to trunk quietly. `add` copies component source
  // from this ref, and trunk can use `@rootnative/core` APIs the installed
  // release does not export yet — which reads to the user as broken generated
  // code with no cause in sight.
  if (registry.fallback) {
    logger.break()

    if (registry.fallback.reason === 'tag-missing') {
      logger.warn(
        `Could not pin the registry to v${registry.fallback.version}; using "main".`,
      )
      logger.warn(
        'Copied component source may not match your installed packages.',
      )
    } else {
      logger.warn('Could not reach npm to pin the registry; using "main".')
      logger.warn(
        'Copied component source will come from the development branch.',
      )
    }

    logger.break()
  }

  // `add` rewrites imports to the alias above, but nothing used to write the
  // matching tsconfig mapping — so an Expo project from `create`, which
  // declares no `paths`, could not resolve a single generated import.
  const tsconfigPatch = await ensureTsconfigPaths(cwd, componentsAlias)

  if (tsconfigPatch.status === 'added') {
    logger.success(
      `Added "${tsconfigPatch.prefix}/*" path alias to tsconfig.json`,
    )
  } else if (tsconfigPatch.status === 'failed') {
    logger.warn(`Could not update tsconfig.json: ${tsconfigPatch.error}`)
    logger.info(
      `Add a "paths" mapping for "${componentsAlias.split('/')[0]}/*" by hand.`,
    )
  }

  // Point AI agents at the LLM docs via CLAUDE.md
  let addLlmDocs = options.yes

  if (!options.yes) {
    const answer = await prompts({
      type: 'confirm',
      name: 'addLlmDocs',
      message: 'Add Root Native LLM docs pointer to CLAUDE.md (for AI agents)?',
      initial: true,
    })
    addLlmDocs = answer.addLlmDocs
  }

  if (addLlmDocs) {
    const result = await ensureLlmDocsPointer(cwd)
    if (result === 'created') {
      logger.success('Created CLAUDE.md with LLM docs pointer')
    } else if (result === 'appended') {
      logger.success('Added LLM docs pointer to CLAUDE.md')
    } else {
      logger.info('CLAUDE.md already points to the Root Native LLM docs')
    }
  }

  // Install @rootnative/core. An installed core stays: an install with no
  // version would move it to `latest`, maybe across a breaking change.
  let installCore = !core.installed && options.yes
  const coreSpec = core.version
    ? `@rootnative/core@${core.version}`
    : '@rootnative/core'

  if (core.installed) {
    logger.info(
      `@rootnative/core ${core.version} is installed. Init keeps it. Run ${chalk.bold('rootnative upgrade')} to update it.`,
    )
  } else if (!options.yes) {
    const answer = await prompts({
      type: 'confirm',
      name: 'installCore',
      message: `Install ${coreSpec}?`,
      initial: true,
    })
    installCore = answer.installCore
  }

  if (installCore) {
    const pm = options.packageManager ?? project.packageManager
    const command = getInstallCommand(pm, [coreSpec])
    const [cmd, ...args] = command.split(' ')

    logger.break()
    logger.info('Installing @rootnative/core...')
    logger.break()

    try {
      await execa(cmd, args, { cwd, stdio: 'inherit' })
      logger.break()
      logger.success('Installed @rootnative/core')
    } catch {
      logger.break()
      logger.error('Failed to install @rootnative/core')
      logger.info(`Run manually: ${chalk.bold(command)}`)
      logger.break()
      logger.warn(
        'rootnative.json is ready. Install @rootnative/core before you add components.',
      )
      logger.break()
      process.exitCode = 1
      return
    }
  }

  logger.break()
  logger.success('Project initialized!')
  logger.info(
    `Add components with: ${chalk.bold('npx rootnative add <component>')}`,
  )
  logger.break()
}
