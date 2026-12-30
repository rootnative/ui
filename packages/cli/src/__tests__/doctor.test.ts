import os from 'node:os'
import path from 'node:path'
import fs from 'fs-extra'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { doctorCommand } from '../commands/doctor'
import { DEFAULT_CONFIG } from '../lib/config'

const SVG = 'react-native-svg'
const SAFE_AREA = 'react-native-safe-area-context'

let cwd: string
let exitCode: typeof process.exitCode

/** An Expo project with a healthy core and inertia, and `installed` next to them. */
async function project(dependencies: string[], installed: string[]) {
  await fs.outputJSON(path.join(cwd, 'package.json'), {
    dependencies: Object.fromEntries(
      ['expo', 'react-native', ...dependencies].map((name) => [name, '*']),
    ),
  })
  for (const name of [
    '@rootnative/core',
    '@rootnative/inertia',
    ...installed,
  ]) {
    await fs.outputJSON(path.join(cwd, 'node_modules', name, 'package.json'), {
      name,
      version: '0.2.2',
    })
  }
}

/** A project of the copy workflow with one component. */
async function copied(source: string) {
  await fs.outputJSON(path.join(cwd, 'rootnative.json'), DEFAULT_CONFIG)
  await fs.outputFile(
    path.join(cwd, 'src/components/ui/thing/Thing.tsx'),
    source,
  )
}

/** Runs doctor. Returns its lines, and whether it found an issue. */
async function doctor() {
  await doctorCommand(cwd)
  const lines = vi.mocked(console.log).mock.calls.map((args) => args.join(' '))
  return { lines, failed: process.exitCode === 1 }
}

beforeEach(async () => {
  cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'rootnative-doctor-'))
  exitCode = process.exitCode
  process.exitCode = undefined
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(async () => {
  process.exitCode = exitCode
  vi.restoreAllMocks()
  await fs.remove(cwd)
})

describe('doctor, the peers that the component package loads', () => {
  it.each([
    [SVG, SAFE_AREA],
    [SAFE_AREA, SVG],
  ])('fails without %s, and gives the command', async (missing, installed) => {
    await project(['@rootnative/components'], [installed])
    const { lines, failed } = await doctor()

    expect(failed).toBe(true)
    expect(lines.join('\n')).toContain(`${missing} is not installed`)
    expect(lines.join('\n')).toContain(`npx expo install ${missing}`)
    expect(lines.join('\n')).toContain(`${installed} installed`)
  })

  it('passes with both', async () => {
    await project(['@rootnative/components'], [SVG, SAFE_AREA])

    expect((await doctor()).failed).toBe(false)
  })

  it('names @rootnative/material3 when the project uses it', async () => {
    await project(
      ['@rootnative/components', '@rootnative/material3'],
      [SAFE_AREA],
    )
    const { lines, failed } = await doctor()

    expect(failed).toBe(true)
    expect(lines.join('\n')).toContain('@rootnative/material3 loads it')
  })

  it('needs neither when no copied component imports them', async () => {
    await project([], [])
    await copied("import { View } from 'react-native'\n")
    const { lines, failed } = await doctor()

    expect(failed).toBe(false)
    expect(lines.join('\n')).not.toContain(SAFE_AREA)
    expect(lines.join('\n')).not.toContain(SVG)
  })

  it('fails without a peer that a copied component imports', async () => {
    await project([], [])
    await copied(`import { SafeAreaView } from '${SAFE_AREA}'\n`)
    const { lines, failed } = await doctor()

    expect(failed).toBe(true)
    expect(lines.join('\n')).toContain(`${SAFE_AREA} is not installed`)
    expect(lines.join('\n')).not.toContain(SVG)
  })
})
