import path from 'node:path'
import chalk from 'chalk'
import { execa } from 'execa'
import fs from 'fs-extra'
import prompts from 'prompts'
import { DEFAULT_CONFIG } from '../lib/config'
import { versionToInstall } from '../lib/core-version'
import { createSpinner, logger } from '../lib/logger'
import { expectOk, request } from '../lib/request'
import type { PackageManager } from '../lib/types'

export interface CreateOptions {
  yes?: boolean
  template?: string
  packageManager?: PackageManager
}

type TemplateName = 'blank' | 'with-router'

interface TemplateSource {
  baseUrl: string
  pinnedVersion: string | null
}

const NPM_REGISTRY = 'https://registry.npmjs.org'
/**
 * Packages that version together with the release being scaffolded, so they can
 * all be pinned to the single `pinnedVersion` resolved from npm.
 *
 * `@rootnative/inertia` is deliberately NOT in this list. It versions on its own
 * ladder — `0.0.5` while core is on `0.0.0-alpha.4` — so pinning it to the core
 * version would ask npm for a release that does not exist. The templates pin it
 * directly instead, and that pin has to satisfy the `@rootnative/inertia` peer
 * range in `packages/components/package.json`. Bumping inertia is the multi-file
 * checklist in CLAUDE.md; the template pins are part of it.
 *
 * The templates import `@rootnative/material3`. `@rootnative/components` is its
 * required peer, and Yarn installs no peers, so the templates list both.
 */
const ROOTNATIVE_PACKAGES = [
  '@rootnative/core',
  '@rootnative/components',
  '@rootnative/material3',
]

/**
 * Resolves the template source by checking the latest published npm version.
 * Fetches templates from the matching git tag to ensure template code is
 * compatible with the installed packages. Falls back to `main` if the tag
 * doesn't include templates yet or npm is unreachable.
 */
async function resolveTemplateSource(): Promise<TemplateSource> {
  const fallback: TemplateSource = {
    baseUrl: `${DEFAULT_CONFIG.registryUrl}/${DEFAULT_CONFIG.registryVersion}/templates`,
    pinnedVersion: null,
  }

  try {
    const data = await request(
      `${NPM_REGISTRY}/@rootnative/core`,
      (response) =>
        expectOk(response).json() as Promise<{
          'dist-tags'?: Record<string, string>
        }>,
    )
    const version = versionToInstall(data['dist-tags'])
    if (!version) return fallback

    // Check if the release tag has templates
    const tagBaseUrl = `${DEFAULT_CONFIG.registryUrl}/v${version}/templates`
    const hasTemplates = await request(
      `${tagBaseUrl}/blank/package.json`,
      (response) => response.ok,
    )

    if (hasTemplates) {
      return { baseUrl: tagBaseUrl, pinnedVersion: version }
    }

    // Tag exists but has no templates yet — use main with pinned version
    return { baseUrl: fallback.baseUrl, pinnedVersion: version }
  } catch {
    return fallback
  }
}

const TEMPLATE_CONFIGS: Record<
  TemplateName,
  { textFiles: string[]; dirs: string[] }
> = {
  blank: {
    textFiles: [
      'package.json',
      'app.json',
      'tsconfig.json',
      'metro.config.js',
      '.gitignore',
      'index.ts',
      'App.tsx',
    ],
    dirs: ['assets'],
  },
  'with-router': {
    textFiles: [
      'package.json',
      'app.json',
      'tsconfig.json',
      'metro.config.js',
      '.gitignore',
      'app/_layout.tsx',
      'app/index.tsx',
    ],
    dirs: ['assets', 'app'],
  },
}

// Fetched with graceful skip, so removing one does not break an older CLI.
const TEMPLATE_BINARY_FILES = [
  'assets/icon.png',
  'assets/adaptive-icon.png',
  'assets/splash.png',
  'assets/favicon.png',
]

// Fetched with graceful skip — older release tags don't include these yet
const TEMPLATE_OPTIONAL_TEXT_FILES = ['CLAUDE.md', 'README.md']

function isValidTemplate(value: string): value is TemplateName {
  return value in TEMPLATE_CONFIGS
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export interface ProjectTarget {
  /** Slug used for the package name, the Expo slug and the scheme. */
  projectName: string
  /** Absolute directory the template is written into. */
  targetDir: string
  /** True when the template goes into the directory the user is already in. */
  useCurrentDir: boolean
}

export type ProjectTargetResult =
  | { ok: true; target: ProjectTarget }
  | { ok: false; reason: 'invalid-name' | 'invalid-folder-name' }

function isCurrentDirName(input: string): boolean {
  const trimmed = input.trim()
  return trimmed === '.' || trimmed === './' || trimmed === '.\\'
}

/**
 * Turns the user's name input into a target directory.
 *
 * `.` means "scaffold into the current folder and take the project name from
 * it" — the folder is kept, and only conflicting files are ever written.
 *
 * The guard on the last branch is load-bearing. `slugify` strips every
 * character that is not a letter or a digit, so `'.'` used to become `''` and
 * `path.resolve(cwd, '')` is the current directory. `create .` then took the
 * "directory already exists" path and ran `fs.remove` on the user's own working
 * directory, which deleted `.git` with it. An empty slug is now an error, and
 * anything that still resolves back to the current directory is treated as
 * current-directory mode instead of as a delete target.
 */
export function resolveProjectTarget(
  input: string,
  cwd: string,
): ProjectTargetResult {
  const currentDir = path.resolve(cwd)

  if (isCurrentDirName(input)) {
    const projectName = slugify(path.basename(currentDir))
    if (!projectName) return { ok: false, reason: 'invalid-folder-name' }
    return {
      ok: true,
      target: { projectName, targetDir: currentDir, useCurrentDir: true },
    }
  }

  const projectName = slugify(input)
  if (!projectName) return { ok: false, reason: 'invalid-name' }

  const targetDir = path.resolve(currentDir, projectName)
  return {
    ok: true,
    target: {
      projectName,
      targetDir,
      useCurrentDir: targetDir === currentDir,
    },
  }
}

/**
 * Every path the template can write, relative to the target directory.
 *
 * The optional and binary entries are included on purpose. They are fetched
 * with a graceful skip, so a listed file is not always written — over-warning
 * costs one confirmation, while under-warning overwrites a file the user keeps.
 */
export function templateFiles(templateName: TemplateName): string[] {
  return [
    ...TEMPLATE_CONFIGS[templateName].textFiles,
    ...TEMPLATE_OPTIONAL_TEXT_FILES,
    ...TEMPLATE_BINARY_FILES,
  ]
}

/** Returns the subset of `files` that already exists in `dir`. */
export async function findConflicts(
  dir: string,
  files: string[],
): Promise<string[]> {
  const conflicts: string[] = []
  for (const file of files) {
    if (await fs.pathExists(path.join(dir, file))) conflicts.push(file)
  }
  return conflicts
}

/**
 * Puts the project's display name in the first `# ` title of the template
 * README. The rest of the README stays as the template writes it.
 *
 * The template keeps its own title, because `create` fetches the template of
 * the latest release, and an older CLI must still get a usable README.
 */
export function projectReadme(readme: string, displayName: string): string {
  // A function, so a `$` in the name isn't read as a replacement pattern.
  return readme.replace(/^# .*$/m, () => `# ${displayName}`)
}

function toDisplayName(slug: string): string {
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function getInstallCommand(pm: PackageManager): string {
  switch (pm) {
    case 'pnpm':
      return 'pnpm install'
    case 'yarn':
      return 'yarn'
    case 'bun':
      return 'bun install'
    default:
      return 'npm install'
  }
}

function fetchText(url: string): Promise<string> {
  return request(url, (response) => expectOk(response).text())
}

function fetchTextOptional(url: string): Promise<string | null> {
  return request(url, (response) => (response.ok ? response.text() : null))
}

function fetchBinary(url: string): Promise<Buffer | null> {
  return request(url, async (response) =>
    response.ok ? Buffer.from(await response.arrayBuffer()) : null,
  )
}

interface ProjectNames {
  projectName: string
  displayName: string
}

/**
 * Every file of the new project by path, with the names and versions filled in.
 *
 * It only downloads. `create` can delete a folder and overwrite files, so a
 * download that fails halfway has to fail before the first change on disk.
 */
async function fetchProjectFiles(
  templateName: TemplateName,
  { projectName, displayName }: ProjectNames,
): Promise<Map<string, string | Buffer>> {
  const { baseUrl, pinnedVersion } = await resolveTemplateSource()
  const templateBaseUrl = `${baseUrl}/${templateName}`
  const files = new Map<string, string | Buffer>()

  for (const file of TEMPLATE_CONFIGS[templateName].textFiles) {
    let content = await fetchText(`${templateBaseUrl}/${file}`)

    if (file === 'package.json') {
      const pkg = JSON.parse(content)
      pkg.name = projectName

      // Pin @rootnative/* versions to the published version
      if (pinnedVersion) {
        for (const pkgName of ROOTNATIVE_PACKAGES) {
          if (pkg.dependencies?.[pkgName]) {
            pkg.dependencies[pkgName] = pinnedVersion
          }
        }
      }

      content = JSON.stringify(pkg, null, 2) + '\n'
    }

    if (file === 'app.json') {
      const appJson = JSON.parse(content)
      appJson.expo.name = displayName
      appJson.expo.slug = projectName
      if (appJson.expo.scheme) {
        appJson.expo.scheme = projectName
      }
      content = JSON.stringify(appJson, null, 2) + '\n'
    }

    files.set(file, content)
  }

  // Optional text files — skip when the template source doesn't have them
  for (const file of TEMPLATE_OPTIONAL_TEXT_FILES) {
    const content = await fetchTextOptional(`${templateBaseUrl}/${file}`)
    if (content !== null) {
      files.set(
        file,
        file === 'README.md' ? projectReadme(content, displayName) : content,
      )
    }
  }

  // Binary files (assets) — skip when the template source doesn't have them
  for (const file of TEMPLATE_BINARY_FILES) {
    const buffer = await fetchBinary(`${templateBaseUrl}/${file}`)
    if (buffer) files.set(file, buffer)
  }

  return files
}

export async function createCommand(
  name: string | undefined,
  options: CreateOptions = {},
): Promise<void> {
  logger.break()

  // --- Template ---
  let templateName: TemplateName

  if (options.template) {
    if (!isValidTemplate(options.template)) {
      logger.error(
        `Unknown template "${options.template}". Available: blank, with-router`,
      )
      process.exit(1)
    }
    templateName = options.template
  } else if (options.yes) {
    templateName = 'blank'
  } else {
    const { value } = await prompts({
      type: 'select',
      name: 'value',
      message: 'Template:',
      choices: [
        { title: 'Blank', description: 'Minimal setup', value: 'blank' },
        {
          title: 'With Router',
          description: 'Includes Expo Router',
          value: 'with-router',
        },
      ],
      initial: 0,
    })
    if (value === undefined) {
      logger.info('Create cancelled.')
      return
    }
    templateName = value
  }

  // --- Project name ---
  let nameInput: string

  if (name) {
    nameInput = name
  } else {
    const { value } = await prompts({
      type: 'text',
      name: 'value',
      message: 'Project name:',
      initial: 'my-app',
      validate: (v: string) =>
        v.trim().length > 0 || 'Project name is required',
    })
    if (!value) {
      logger.info('Create cancelled.')
      return
    }
    nameInput = value
  }

  // The prompted value goes through the same resolver as the argument, so `.`
  // typed at the prompt cannot reach a different code path than `create .`.
  const resolved = resolveProjectTarget(nameInput, process.cwd())

  if (!resolved.ok) {
    if (resolved.reason === 'invalid-folder-name') {
      logger.error(
        `Cannot make a project name from the folder ${chalk.bold(
          path.basename(path.resolve(process.cwd())),
        )}.`,
      )
      logger.info(
        `Give a name instead: ${chalk.bold('npx rootnative create my-app')}`,
      )
    } else {
      logger.error(`${chalk.bold(nameInput)} is not a usable project name.`)
      logger.info('Use letters and numbers, for example my-app.')
    }
    process.exit(1)
  }

  const { projectName, targetDir, useCurrentDir } = resolved.target

  // --- Display name ---
  let displayName: string

  if (options.yes) {
    displayName = toDisplayName(projectName)
  } else {
    const { value } = await prompts({
      type: 'text',
      name: 'value',
      message: 'Display name (shown on home screen):',
      initial: toDisplayName(projectName),
    })
    if (!value) {
      logger.info('Create cancelled.')
      return
    }
    displayName = value
  }

  // --- Package manager ---
  let packageManager: PackageManager

  if (options.packageManager) {
    packageManager = options.packageManager
  } else if (options.yes) {
    packageManager = 'npm'
  } else {
    const { value } = await prompts({
      type: 'select',
      name: 'value',
      message: 'Package manager:',
      choices: [
        { title: 'npm', value: 'npm' },
        { title: 'yarn', value: 'yarn' },
        { title: 'pnpm', value: 'pnpm' },
        { title: 'bun', value: 'bun' },
      ],
      initial: 0,
    })
    if (value === undefined) {
      logger.info('Create cancelled.')
      return
    }
    packageManager = value
  }

  // --- Check target directory ---
  let replaceDir = false

  if (useCurrentDir) {
    // Never delete the current directory. Only the files the template writes
    // are at stake, so ask about those and leave everything else alone.
    const conflicts = await findConflicts(
      targetDir,
      templateFiles(templateName),
    )

    if (conflicts.length > 0) {
      logger.warn('These files in the current directory will be overwritten:')
      for (const file of conflicts) {
        logger.info(`  ${file}`)
      }
      logger.break()

      if (options.yes) {
        logger.error('Nothing was changed.')
        logger.info('Move or delete these files, then run create again.')
        process.exit(1)
      }

      const { overwrite } = await prompts({
        type: 'confirm',
        name: 'overwrite',
        message: 'Overwrite them?',
        initial: false,
      })

      if (!overwrite) {
        logger.info('Create cancelled.')
        return
      }
    }
  } else if (await fs.pathExists(targetDir)) {
    if (options.yes) {
      logger.warn(`Directory ${chalk.bold(projectName)} already exists.`)
      process.exit(1)
    }

    const { overwrite } = await prompts({
      type: 'confirm',
      name: 'overwrite',
      message: `Directory ${chalk.bold(projectName)} already exists. Delete it and all of its contents?`,
      initial: false,
    })

    if (!overwrite) {
      logger.info('Create cancelled.')
      return
    }

    replaceDir = true
  }

  // --- Create the project ---
  const spinner = createSpinner('Downloading the template...')
  spinner.start()

  let files: Map<string, string | Buffer>
  try {
    files = await fetchProjectFiles(templateName, { projectName, displayName })
  } catch (error) {
    spinner.fail('Failed to download the template. No file was changed.')
    throw error
  }

  spinner.text = 'Creating project...'
  try {
    if (replaceDir) await fs.remove(targetDir)

    for (const dir of TEMPLATE_CONFIGS[templateName].dirs) {
      await fs.ensureDir(path.join(targetDir, dir))
    }
    for (const [file, content] of files) {
      await fs.outputFile(path.join(targetDir, file), content)
    }

    spinner.succeed('Project created')
  } catch (error) {
    spinner.fail('Failed to create project')
    throw error
  }

  // --- Install dependencies ---
  const installCmd = getInstallCommand(packageManager)
  let shouldInstall = options.yes

  if (!options.yes) {
    const { value } = await prompts({
      type: 'confirm',
      name: 'value',
      message: 'Install dependencies?',
      initial: true,
    })
    shouldInstall = value
  }

  let isInstalled = false
  if (shouldInstall) {
    const [cmd, ...args] = installCmd.split(' ')

    logger.break()
    logger.info('Installing dependencies...')
    logger.break()

    try {
      await execa(cmd, args, { cwd: targetDir, stdio: 'inherit' })
      logger.break()
      logger.success('Dependencies installed')
      isInstalled = true
    } catch {
      logger.break()
      logger.error('Failed to install dependencies')
      process.exitCode = 1
    }
  }

  // --- Done ---
  logger.break()
  if (shouldInstall && !isInstalled) {
    logger.warn(
      `Project ${chalk.bold(displayName)} is created, but its dependencies aren't installed.`,
    )
  } else {
    logger.success(`Project ${chalk.bold(displayName)} is ready!`)
  }
  logger.break()
  logger.info('Next steps:')
  if (!useCurrentDir) {
    logger.info(`  cd ${projectName}`)
  }
  if (!isInstalled) {
    logger.info(`  ${installCmd}`)
  }
  logger.info('  npx expo start')
  logger.break()
}
