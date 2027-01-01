import path from 'node:path'
import fs from 'fs-extra'

const CLAUDE_MD = 'CLAUDE.md'

// One of these paths in CLAUDE.md means the pointer is already there. The
// second one is in the pointer of older versions.
const POINTER_MARKERS = [
  '@rootnative/material3/llms.txt',
  '@rootnative/components/llms.txt',
]

export const LLM_DOCS_POINTER = `## Root Native UI docs for AI agents

This project uses Root Native UI (\`@rootnative/*\`). LLM-optimized docs:

- \`node_modules/@rootnative/material3/llms.txt\` — all component props for the exact installed version (works offline)
- \`node_modules/@rootnative/core/llms.txt\` — theme system API (\`ThemeProvider\`, \`useTheme\`, \`defineTheme\`)
- https://rootnative.org/ui/llms.txt — hosted overview (latest release)
- https://rootnative.org/ui/llms-full.txt — hosted complete API reference (latest release)

Prefer the \`node_modules\` copies — they match the installed version exactly.

After an update of the \`@rootnative/*\` packages, run \`npx rootnative@latest doctor --fix\`, and then the type check of the project. \`doctor\` lists each change that is left, with the file, the line and the code to write.
`

export type LlmDocsPointerResult = 'created' | 'appended' | 'already-present'

/**
 * Creates CLAUDE.md with the Root Native LLM-docs pointer, or appends the
 * pointer section to an existing CLAUDE.md. No-op when the file already
 * references the Root Native llms.txt docs.
 */
export async function ensureLlmDocsPointer(
  cwd: string,
): Promise<LlmDocsPointerResult> {
  const filePath = path.join(cwd, CLAUDE_MD)

  if (!(await fs.pathExists(filePath))) {
    await fs.outputFile(filePath, `# CLAUDE.md\n\n${LLM_DOCS_POINTER}`)
    return 'created'
  }

  const existing = await fs.readFile(filePath, 'utf8')

  if (POINTER_MARKERS.some((marker) => existing.includes(marker))) {
    return 'already-present'
  }

  const separator = existing.endsWith('\n') ? '\n' : '\n\n'
  await fs.outputFile(filePath, `${existing}${separator}${LLM_DOCS_POINTER}`)
  return 'appended'
}
