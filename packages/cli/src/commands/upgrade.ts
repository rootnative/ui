import chalk from 'chalk'
import { execa } from 'execa'
import prompts from 'prompts'
import semver from 'semver'
import { configExists, readConfig, writeConfig } from '../lib/config'
import {
  fetchCorePackument,
  fitsReactNative,
  getInstalledPackage,
  getProjectDeps,
  getProjectReactNative,
  lineOf,
  newestInLine,
} from '../lib/core-version'
import {
  detectProject,
  formatCommand,
  getInstallCommand,
  getInstallCommands,
} from '../lib/detector'
import {
  fitsRange,
  INERTIA,
  inertiaInstallSpecs,
  inertiaRangeOf,
  isNewerThanRange,
  rangeForReactNative,
} from '../lib/inertia'
import { createSpinner, logger } from '../lib/logger'
import { notesFor, planMovesWithCore, specLike } from '../lib/package-versions'
import { resolveRegistryVersion } from '../lib/registry-version'
import type { PackageManager } from '../lib/types'
import { getCliVersion } from '../lib/version'
import { updateCommand } from './update'

const CORE = '@rootnative/core'
const DYNAMIC_COLOR = '@rootnative/dynamic-color'

interface PeerDepDiff {
  added: Record<string, string>
  changed: Record<string, { from: string; to: string }>
  removed: string[]
}

export interface UpgradeOptions {
  yes?: boolean
  all?: boolean
  /** Move to the newest line, also across a breaking change. */
  latest?: boolean
  packageManager?: PackageManager
}

function diffPeerDeps(
  current: Record<string, string> | undefined,
  latest: Record<string, string> | undefined,
): PeerDepDiff {
  const currentDeps = current ?? {}
  const latestDeps = latest ?? {}

  const added: Record<string, string> = {}
  const changed: Record<string, { from: string; to: string }> = {}
  const removed: string[] = []

  // Find added and changed
  for (const [pkg, range] of Object.entries(latestDeps)) {
    if (!(pkg in currentDeps)) {
      added[pkg] = range
    } else if (currentDeps[pkg] !== range) {
      changed[pkg] = {
        from: currentDeps[pkg],
        to: range,
      }
    }
  }

  // Find removed
  for (const pkg of Object.keys(currentDeps)) {
    if (!(pkg in latestDeps)) {
      removed.push(pkg)
    }
  }

  return { added, changed, removed }
}

function hasDiffChanges(diff: PeerDepDiff): boolean {
  return (
    Object.keys(diff.added).length > 0 ||
    Object.keys(diff.changed).length > 0 ||
    diff.removed.length > 0
  )
}

/**
 * Move the project's registry pin to the release tag of `version`, the core
 * that the project has after the upgrade.
 *
 * `init` pins `registryVersion` so component source is reproducible, which also
 * means a pinned project cannot pick up new component source on its own —
 * `upgrade` is the escape hatch. This has to run BEFORE `update --all`, or the
 * component files would be re-fetched from the tag we just moved off.
 */
async function repinRegistryVersion(
  cwd: string,
  version: string,
): Promise<void> {
  const config = await readConfig(cwd)
  const next = await resolveRegistryVersion(version)

  // A failed resolve returns `main`, which would move a correctly pinned
  // project backwards onto trunk just because npm was slow. Keep the pin and
  // say why instead — `upgrade` is not the place to lose reproducibility.
  if (next.fallback && config.registryVersion !== 'main') {
    logger.warn(
      `Kept the registry pinned to ${chalk.bold(config.registryVersion)} — could not resolve a newer release tag.`,
    )
    return
  }

  if (config.registryVersion === next.version) return

  await writeConfig(cwd, { ...config, registryVersion: next.version })
  logger.success(`Registry pinned to ${chalk.bold(next.version)}`)
}

function logNewerLine(version: string, installed: string): void {
  logger.info(
    `${chalk.bold(`v${version}`)} starts a newer line, with breaking changes. Read ${chalk.bold(notesFor(installed, version))} first. Then run ${chalk.bold('rootnative upgrade --latest')} to move to it.`,
  )
}

export async function upgradeCommand(
  cwd: string,
  options: UpgradeOptions = {},
): Promise<void> {
  logger.break()

  // 1. Read config and detect project. A project that installs the packages
  // from npm has no config, and no copied file to update.
  const hasConfig = await configExists(cwd)
  const spinner = createSpinner('Detecting project...')
  spinner.start()
  const project = await detectProject(cwd)
  spinner.stop()

  if (project.type === 'unknown') {
    logger.error('No React Native or Expo project detected.')
    process.exit(1)
  }

  // 2. Check installed @rootnative/core version
  const installed = getInstalledPackage(cwd, '@rootnative/core')

  if (!installed) {
    logger.error(
      '@rootnative/core is not installed. Run "rootnative init" first.',
    )
    process.exit(1)
  }

  // 3. Fetch the versions on npm
  const fetchSpinner = createSpinner('Checking for updates...')
  fetchSpinner.start()
  const packument = await fetchCorePackument()
  if (!packument?.latest) {
    fetchSpinner.fail('Could not read @rootnative/core from npm')
    process.exit(1)
  }
  fetchSpinner.succeed('Checked npm registry')

  // A newer line can break the API or drop the react-native of the project,
  // so only `--latest` leaves the line of the installed core.
  const targetVersion = options.latest
    ? packument.latest
    : newestInLine(packument, installed.version)
  const target = packument.versions[targetVersion] ?? {
    version: targetVersion,
  }
  const newerLine = semver.gt(packument.latest, targetVersion)
    ? packument.latest
    : null
  const crossesLine = lineOf(targetVersion) !== lineOf(installed.version)

  const projectDeps = getProjectDeps(cwd)
  const inertia = getInstalledPackage(cwd, INERTIA)
  const inertiaRange = inertiaRangeOf(target)
  const { moves, unknown } = await planMovesWithCore(
    cwd,
    projectDeps,
    targetVersion,
  )
  const movesCore = installed.version !== targetVersion

  // 4. Compare versions
  if (!movesCore && moves.length === 0) {
    logger.break()
    logger.success(
      newerLine
        ? `Already on the newest ${lineOf(installed.version)}.x version ${chalk.bold(`v${installed.version}`)}`
        : `Already on the latest version ${chalk.bold(`v${installed.version}`)}`,
    )
    if (newerLine) logNewerLine(newerLine, installed.version)
    if (inertia && inertiaRange && !fitsRange(inertia.version, inertiaRange)) {
      // With an inertia above the range, the install command of the range
      // moves it back one line. A newer line of core is the move forward.
      const fix =
        newerLine && isNewerThanRange(inertia.version, inertiaRange)
          ? 'rootnative upgrade --latest'
          : getInstallCommand(
              options.packageManager ?? project.packageManager,
              inertiaInstallSpecs(inertiaRange, projectDeps),
            )
      logger.warn(
        `v${installed.version} needs ${INERTIA} ${inertiaRange}, and this project has ${inertia.version}. Run: ${chalk.bold(fix)}`,
      )
    }
    logger.break()

    if (hasConfig) await repinRegistryVersion(cwd, installed.version)

    if (options.all && hasConfig) {
      logger.info('Updating installed components...')
      await updateCommand([], cwd, {
        all: true,
        dryRun: false,
        yes: options.yes,
      })
    }

    return
  }

  logger.break()
  logger.info(`Installed: ${chalk.bold(`v${installed.version}`)}`)
  logger.info(`Target:    ${chalk.bold(chalk.green(`v${target.version}`))}`)

  // 5. Diff peer dependencies
  const diff = diffPeerDeps(installed.peerDependencies, target.peerDependencies)

  if (hasDiffChanges(diff)) {
    logger.break()
    console.log(chalk.bold('Peer dependency changes:'))
    logger.break()

    for (const [pkg, range] of Object.entries(diff.added)) {
      console.log(`  ${chalk.green('+')} ${pkg} ${chalk.dim(range)}`)
    }

    for (const [pkg, { from, to }] of Object.entries(diff.changed)) {
      console.log(
        `  ${chalk.yellow('~')} ${pkg} ${chalk.dim(from)} → ${chalk.dim(to)}`,
      )
    }

    for (const pkg of diff.removed) {
      console.log(`  ${chalk.red('-')} ${pkg}`)
    }
  }

  // 6. Determine what needs to be installed
  // A version in each spec: a bare name installs `latest`, maybe of a newer
  // line. The spec keeps the range style of the project, and a package that
  // the project lacks gets the style of core.
  const coreSpec = specLike(CORE, target.version, projectDeps[CORE])
  const moveSpecs = moves.map(({ name, to }) =>
    specLike(name, to, projectDeps[name] ?? projectDeps[CORE]),
  )
  const reactNative = getProjectReactNative(cwd)
  const optionalMeta = target.peerDependenciesMeta ?? {}

  // The required peers of the target that the project doesn't have
  const targetPeers = target.peerDependencies ?? {}
  const newPeers: Record<string, string> = {}
  for (const [pkg, range] of Object.entries(targetPeers)) {
    const isOptional = optionalMeta[pkg]?.optional === true
    if (pkg !== INERTIA && !isOptional && !projectDeps[pkg]) {
      newPeers[pkg] = rangeForReactNative(
        range,
        targetPeers['react-native'],
        reactNative,
      )
    }
  }

  const isInertiaNew = !projectDeps[INERTIA]
  const isInertiaAbove =
    inertia !== null &&
    inertiaRange !== undefined &&
    isNewerThanRange(inertia.version, inertiaRange)
  // The install of the range moves an inertia above it back one line. It
  // stays when a newer line of core can admit it.
  const keepsInertia = isInertiaAbove && newerLine !== null
  const movesInertia =
    inertiaRange !== undefined &&
    !keepsInertia &&
    (isInertiaNew ||
      (inertia !== null && !fitsRange(inertia.version, inertiaRange)))
  const inertiaSpecs = movesInertia
    ? inertiaInstallSpecs(inertiaRange, projectDeps)
    : []

  // 7. Show plan and prompt
  logger.break()
  console.log(chalk.bold('Upgrade plan:'))
  logger.break()
  if (movesCore) {
    console.log(
      `  ${chalk.cyan('upgrade')} @rootnative/core ${chalk.dim(`v${installed.version}`)} → ${chalk.green(`v${target.version}`)}`,
    )
  }
  for (const { name, from, to } of moves) {
    console.log(
      from
        ? `  ${chalk.cyan('upgrade')} ${name} ${chalk.dim(`v${from}`)} → ${chalk.green(`v${to}`)}`
        : `  ${chalk.green('install')} ${name} ${chalk.green(`v${to}`)} ${chalk.dim('(a package of this project needs it)')}`,
    )
  }
  for (const name of unknown) {
    logger.warn(
      `npm has no version of ${name} for @rootnative/core ${target.version}. Update it by hand.`,
    )
  }
  if (DYNAMIC_COLOR in projectDeps && semver.gte(target.version, '0.3.0-0')) {
    logger.break()
    logger.info(
      `${DYNAMIC_COLOR} has no version for @rootnative/core ${target.version}. Uninstall it, and import its names from @rootnative/material3/dynamic-color.`,
    )
  }

  const newDeps = Object.keys(newPeers)
  if (newDeps.length > 0) {
    for (const pkg of newDeps) {
      console.log(
        `  ${chalk.green('install')} ${pkg} ${chalk.dim('(new peer dependency)')}`,
      )
    }
  }

  for (const spec of inertiaSpecs) {
    const reason = isInertiaNew
      ? '(new peer dependency)'
      : `(v${target.version} needs ${INERTIA} ${inertiaRange})`
    const action = isInertiaNew
      ? chalk.green('install')
      : isInertiaAbove
        ? chalk.yellow('downgrade')
        : chalk.green('upgrade')
    console.log(`  ${action} ${spec} ${chalk.dim(reason)}`)
  }
  if (keepsInertia) {
    logger.break()
    logger.warn(
      `v${target.version} needs ${INERTIA} ${inertiaRange}, and this project has ${inertia?.version}. It stays as it is. Run ${chalk.bold('rootnative upgrade --latest')} for a core that admits it.`,
    )
  }

  // Show optional deps that aren't installed
  const missingOptional: string[] = []
  for (const [pkg] of Object.entries(targetPeers)) {
    const isOptional = optionalMeta[pkg]?.optional === true
    if (isOptional && !projectDeps[pkg]) {
      missingOptional.push(pkg)
    }
  }

  if (missingOptional.length > 0) {
    logger.break()
    logger.info(
      `Optional peer dependencies not installed: ${chalk.dim(missingOptional.join(', '))}`,
    )
  }

  if (newerLine) {
    logger.break()
    logNewerLine(newerLine, installed.version)
  }

  if (crossesLine) {
    logger.break()
    logger.warn(
      `v${target.version} starts a new line, with breaking changes. Read ${chalk.bold(notesFor(installed.version, target.version))} before you go on.`,
    )
  }

  if (reactNative && !fitsReactNative(target, reactNative)) {
    logger.break()
    logger.warn(
      `v${target.version} needs react-native ${target.peerDependencies?.['react-native']}, and this project has ${reactNative}. Upgrade React Native (or Expo) first.`,
    )
  }

  logger.break()

  // 8. Confirm. With no terminal, the question ends the process with no
  // message and exit code 0, so a script reads a success.
  if (!options.yes && !process.stdin.isTTY) {
    logger.error(
      `No terminal to ask the question on. Add ${chalk.bold('--yes')} to run the upgrade with no question.`,
    )
    process.exit(1)
  }

  if (!options.yes) {
    const { proceed } = await prompts({
      type: 'confirm',
      name: 'proceed',
      message: 'Proceed with upgrade?',
      initial: true,
    })

    if (!proceed) {
      logger.info('Upgrade cancelled.')
      return
    }
  }

  // 9. Run install
  const packageManager = options.packageManager ?? project.packageManager
  const commands = [
    ...getInstallCommands({ type: project.type, packageManager }, newPeers),
    getInstallCommand(packageManager, [
      ...(movesCore ? [coreSpec] : []),
      ...moveSpecs,
      ...inertiaSpecs,
    ]).split(' '),
  ]

  logger.break()
  logger.info('Upgrading the Root Native UI packages...')
  logger.break()

  try {
    for (const [file = '', ...args] of commands) {
      await execa(file, args, { cwd, stdio: 'inherit' })
    }
    logger.break()
    logger.success('Upgrade complete')
  } catch {
    logger.break()
    logger.error('Failed to upgrade')
    for (const command of commands) {
      logger.error(`Run manually: ${chalk.bold(formatCommand(command))}`)
    }
    process.exit(1)
  }

  // 10. Verify new version
  const updated = getInstalledPackage(cwd, '@rootnative/core')

  logger.break()
  if (updated) {
    logger.success(
      `@rootnative/core upgraded to ${chalk.bold(`v${updated.version}`)}`,
    )
  }

  if (moves.length > 0) {
    logger.success(
      `Installed ${moves.map(({ name, to }) => `${name}@${to}`).join(', ')}`,
    )
  }

  if (inertiaSpecs.length > 0) {
    logger.success(`Installed ${inertiaSpecs.join(', ')}`)
  }

  if (newDeps.length > 0) {
    logger.success(`Installed ${newDeps.length} new peer dependency(s)`)
  }

  if (diff.removed.length > 0) {
    logger.break()
    logger.info(
      `The following peer dependencies are no longer required and can be removed:`,
    )
    for (const pkg of diff.removed) {
      logger.info(`  ${pkg}`)
    }
  }

  // 11. Re-pin the registry to the tag matching the version just installed,
  // before any component files are re-fetched.
  if (hasConfig)
    await repinRegistryVersion(cwd, updated?.version ?? target.version)

  logger.break()

  // 12. Optionally update all installed component files
  if (options.all && hasConfig) {
    logger.info('Updating installed components...')
    await updateCommand([], cwd, {
      all: true,
      dryRun: false,
      yes: options.yes,
    })
  }

  if (crossesLine) {
    // With the version: a bare `npx rootnative` can run an older CLI from the
    // cache, which doesn't know the new line.
    logger.info(
      `Run ${chalk.bold(`npx rootnative@${getCliVersion()} doctor`)} to find the code that the new line breaks.`,
    )
    logger.break()
  }
}
