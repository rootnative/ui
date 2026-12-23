#!/usr/bin/env node
// Prints the GitHub Release notes of one version: its section of
// CHANGELOG.md, with a link to the full file.
//
//   node scripts/release-notes.mjs 0.1.0 > notes.md
//
// It exits with code 1 when CHANGELOG.md has no section for the version, as
// for a prerelease. The release workflow then lets GitHub write the notes.
//
// The CHANGELOG wraps its lines. A GitHub Release shows each line break as a
// break, so the script joins the lines of each paragraph and list item. A
// relative link becomes a link to the file on GitHub, because a release page
// has no folder to resolve it from.

import { readFileSync } from 'node:fs'

const REPO = 'https://github.com/rootnative/ui/blob/main/'

const version = process.argv[2]
if (!version) {
  console.error('Usage: node scripts/release-notes.mjs <version>')
  process.exit(2)
}

const lines = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8')
  .replace(/\r\n/g, '\n')
  .split('\n')

const escaped = version.replace(/[.+]/g, '\\$&')
const heading = new RegExp(`^## \\[?${escaped}\\]?(\\s|$)`)
const start = lines.findIndex((line) => heading.test(line))
if (start === -1) {
  console.error(`CHANGELOG.md has no section for ${version}.`)
  process.exit(1)
}
const end = lines.findIndex((line, index) => index > start && /^## /.test(line))
const section = lines.slice(start + 1, end === -1 ? undefined : end)

/** A line that starts a new block, so it never joins the line above. */
const startsBlock = (line) => /^\s*([-*+] |\d+\. |#|>|\||```)/.test(line)

const out = []
let inCode = false
for (const line of section) {
  if (/^\s*```/.test(line)) inCode = !inCode
  const previous = out.at(-1)
  const joins =
    !inCode &&
    line.trim() !== '' &&
    !startsBlock(line) &&
    previous !== undefined &&
    previous.trim() !== '' &&
    !/^\s*(#|```|\|)/.test(previous)
  if (joins) out[out.length - 1] = `${previous} ${line.trim()}`
  else out.push(line)
}

const body = out
  .join('\n')
  .trim()
  .replace(
    /\]\((?!https?:|#|mailto:)([^)\s]+)\)/g,
    (_, target) => `](${REPO}${target})`,
  )

console.log(
  `${body}\n\nThe full history is in [CHANGELOG.md](${REPO}CHANGELOG.md).`,
)
