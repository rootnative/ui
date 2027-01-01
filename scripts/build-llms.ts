/**
 * LLM Documentation Build Script
 *
 * Auto-generates per-package llms.txt files for npm and a combined
 * docs/static/llms-full.txt for the documentation site.
 *
 * Component props are extracted from TypeScript source files.
 * Everything else (examples, API docs, CLI docs) uses static templates.
 *
 * Usage: npx tsx scripts/build-llms.ts
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// ============================================================
// Constants
// ============================================================

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const COMPONENTS_SRC = path.join(ROOT, 'packages/material3/src')

const readPkg = (p: string) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf-8'))

const CORE_VERSION: string = readPkg('packages/core/package.json').version
const COMPONENTS_VERSION: string = readPkg(
  'packages/components/package.json',
).version
const MATERIAL3_VERSION: string = readPkg(
  'packages/material3/package.json',
).version
const CLI_VERSION: string = readPkg('packages/cli/package.json').version
const ICONS_VERSION: string = readPkg('packages/icons/package.json').version
// Read the inertia peer range rather than hard-coding it. A literal here
// drifted two releases behind (it still said `>=0.0.4` at 0.0.6), because a
// version bump has no reason to bring anyone to this file.
//
// Read it *per package*, not once. The ranges are deliberately allowed to
// differ — `material3` uses far more inertia API than `core`, so it carries
// the higher floor — and one shared constant quietly published `core`'s
// lower floor as the requirement for `material3` too.
const inertiaPeerOf = (pkg: string): string =>
  readPkg(`packages/${pkg}/package.json`).peerDependencies[
    '@rootnative/inertia'
  ]

const CORE_INERTIA_PEER: string = inertiaPeerOf('core')
const COMPONENTS_INERTIA_PEER: string = inertiaPeerOf('material3')

// Every other runtime requirement in the generated headers is read the same
// way, and for the same reason the inertia range already is. A literal here has
// no reason to bring anyone to this file when a version moves, and all of them
// had gone stale: the headers still advertised `react >=18`, `react-native
// >=0.72`, `react-native-reanimated >=4` and `react-native-worklets >=0.5` on a
// tree whose real floors are 19.2.3, 0.83.0, 4.5.0 and 0.10.0, and still named
// Expo SDK 54 three SDKs later. `llms.txt` is the file CLAUDE.md tells an agent
// to trust over the hosted docs, so an understated floor there is worse than no
// statement at all — it reads as permission to install a combination the
// package rejects.
const peerOf = (pkg: string, dep: string): string => {
  const range = readPkg(`packages/${pkg}/package.json`).peerDependencies?.[dep]

  if (!range) {
    throw new Error(
      `packages/${pkg}/package.json declares no ${dep} peer — the generated ` +
        "llms.txt must not state a requirement the package doesn't declare.",
    )
  }

  return range
}

const CORE_REACT: string = peerOf('core', 'react')
const CORE_RN: string = peerOf('core', 'react-native')

const COMPONENTS_CORE_PEER: string = peerOf('material3', '@rootnative/core')
const COMPONENTS_REACT: string = peerOf('material3', 'react')
const COMPONENTS_RN: string = peerOf('material3', 'react-native')
const COMPONENTS_SAFE_AREA: string = peerOf(
  'material3',
  'react-native-safe-area-context',
)
const COMPONENTS_REANIMATED: string = peerOf(
  'material3',
  'react-native-reanimated',
)
const COMPONENTS_WORKLETS: string = peerOf('material3', 'react-native-worklets')
const COMPONENTS_VECTOR_ICONS: string = peerOf(
  'material3',
  '@react-native-vector-icons/material-design-icons',
)

const COMPONENTS_MATERIAL3_PEER: string = peerOf(
  'components',
  '@rootnative/material3',
)

const ICONS_CORE_PEER: string = peerOf('icons', '@rootnative/core')
const ICONS_REACT: string = peerOf('icons', 'react')
const ICONS_RN: string = peerOf('icons', 'react-native')

const CLI_NODE: string = readPkg('packages/cli/package.json').engines.node

// The SDK band, read from the Expo the workspace installs — the same source of
// truth `check-template-pins.ts` uses. Nothing in a peer range names an SDK
// number, so this is the only place it can be derived from rather than typed.
const EXPO_SDK: string = (() => {
  const expoPkg = path.join(ROOT, 'node_modules/expo/package.json')

  if (!fs.existsSync(expoPkg)) {
    throw new Error(
      'node_modules/expo/package.json is missing — the generated llms.txt ' +
        'reads the SDK band from the installed Expo. Run `pnpm install` first.',
    )
  }

  return (
    JSON.parse(fs.readFileSync(expoPkg, 'utf-8')).version as string
  ).split('.')[0]!
})()

// ============================================================
// Type Extraction — Interfaces & Type Aliases from TS source
// ============================================================

interface JsDoc {
  comment: string
  defaultValue?: string
}

interface MemberInfo {
  name: string
  type: string
  optional: boolean
  comment: string
  defaultValue?: string
}

interface InterfaceInfo {
  name: string
  comment: string
  extends: string[]
  members: MemberInfo[]
}

interface TypeAliasInfo {
  name: string
  comment: string
  type: string
}

interface ParseResult {
  interfaces: InterfaceInfo[]
  typeAliases: TypeAliasInfo[]
}

function parseJsDoc(raw: string): JsDoc {
  const inner = raw.replace(/^\s*\/\*\*\s*/, '').replace(/\s*\*\/\s*$/, '')
  const lines = inner.split('\n').map((l) => l.replace(/^\s*\*\s?/, '').trim())

  let comment = ''
  let defaultValue: string | undefined

  for (const line of lines) {
    if (line.startsWith('@default')) {
      defaultValue = line.replace(/^@default\s*/, '').trim()
    } else if (line.startsWith('@')) {
      // skip @example, @see, etc.
    } else if (line) {
      comment += (comment ? ' ' : '') + line
    }
  }

  return { comment, defaultValue }
}

function simplifyType(type: string): string {
  return type
    .replace(/ComponentProps<typeof MaterialDesignIcons>\['name'\]/g, 'string')
    .replace(/IconButtonProps\['icon'\]/g, 'string')
    .replace(
      /KeyboardAvoidingViewProps\['behavior'\]/g,
      "'padding' | 'height' | 'position'",
    )
    .replace(
      /keyof MaterialTheme\['spacing'\]/g,
      "'xs' | 'sm' | 'md' | 'lg' | 'xl'",
    )
}

function splitExtendsClause(text: string): string[] {
  const parts: string[] = []
  let depth = 0
  let current = ''

  for (const char of text) {
    if (char === '<' || char === '(') depth++
    if (char === '>' || char === ')') depth--
    if (char === ',' && depth === 0) {
      parts.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }

  if (current.trim()) parts.push(current.trim())
  return parts
}

/** Open minus closed angle brackets, with `=>` arrows left out of the count. */
function angleDepth(text: string): number {
  const bare = text.replace(/=>/g, '')
  return (bare.match(/</g)?.length ?? 0) - (bare.match(/>/g)?.length ?? 0)
}

function parseTypeSource(content: string): ParseResult {
  const result: ParseResult = { interfaces: [], typeAliases: [] }
  const lines = content.split('\n')
  let i = 0

  function collectJsDoc(): JsDoc {
    let j = i - 1
    while (j >= 0 && lines[j]!.trim() === '') j--
    if (j >= 0 && lines[j]!.trim().endsWith('*/')) {
      let start = j
      while (start > 0 && !lines[start]!.trim().startsWith('/**')) start--
      if (lines[start]!.trim().startsWith('/**')) {
        return parseJsDoc(lines.slice(start, j + 1).join('\n'))
      }
    }
    return { comment: '' }
  }

  while (i < lines.length) {
    const line = lines[i]!

    // --- Type alias ---
    const typeMatch = line.match(/^export type (\w+)\s*=\s*(.*)/)
    if (typeMatch) {
      const jsDoc = collectJsDoc()
      const name = typeMatch[1]!
      let typeValue = typeMatch[2]!.trim()

      // Prettier 3.10 puts a union that fits in 80 columns on the next line,
      // with no leading `|`. Read that line as the type.
      if (!typeValue && /^\s+[^\s|]/.test(lines[i + 1] ?? '')) {
        i++
        typeValue = lines[i]!.trim()
      }

      if (!typeValue) {
        i++
        const typeLines: string[] = []
        while (i < lines.length && lines[i]!.match(/^\s+\|/)) {
          typeLines.push(lines[i]!.trim())
          i++
        }
        typeValue = typeLines.map((l) => l.replace(/^\|\s*/, '')).join(' | ')
      } else {
        // A generic that Prettier wrapped past 80 columns opens on this line
        // and closes on a later one. Follow it until the angle brackets
        // balance, or the alias renders as `Omit<` and nothing else.
        let depth = angleDepth(typeValue)
        i++
        while (depth > 0 && i < lines.length) {
          typeValue += ' ' + lines[i]!.trim()
          depth += angleDepth(lines[i]!)
          i++
        }
        typeValue = typeValue
          .replace(/<\s+/g, '<')
          .replace(/,\s+\|\s*/g, ', ')
          .replace(/\s+>/g, '>')
      }

      result.typeAliases.push({ name, comment: jsDoc.comment, type: typeValue })
      continue
    }

    // --- Interface ---
    // Local (non-exported) interfaces count only when the name ends in
    // `CommonProps`. A props type that makes two props mutually exclusive keeps
    // its shared props in a local `<Name>CommonProps` interface and exports a
    // type alias, so matching `export interface` alone dropped that whole props
    // block — silently, which is this parser's failure mode. Matching *every*
    // local interface is too broad: component files declare private prop bags
    // for internal sub-components (Tooltip, Slider, ButtonGroup), and those
    // shadow the real props type because they are declared earlier in the file.
    if (
      line.startsWith('export interface ') ||
      /^interface \w*CommonProps\b/.test(line)
    ) {
      const jsDoc = collectJsDoc()

      // Collect full declaration up to opening brace
      let declText = ''
      while (i < lines.length && !lines[i]!.includes('{')) {
        declText += lines[i] + ' '
        i++
      }
      declText += lines[i]

      const nameMatch = declText.match(/(?:export )?interface (\w+)/)
      const name = nameMatch![1]!

      // Parse extends clause
      const extendsArr: string[] = []
      const extendsMatch = declText.match(/extends\s+([\s\S]+?)(?:\s*\{)/)
      if (extendsMatch) {
        // Prettier breaks a long `extends Omit<…>` over several lines. Joined,
        // that reads `Omit< TextProps, … >`, which `formatInheritsNote` does
        // not match, and the Inherits line is dropped with no error.
        const normalized = extendsMatch[1]!
          .replace(/\s+/g, ' ')
          .replace(/<\s/g, '<')
          .replace(/,?\s>/g, '>')
          .trim()
        extendsArr.push(...splitExtendsClause(normalized))
      }

      // Skip past opening brace
      i++

      // Parse members
      const members: MemberInfo[] = []
      let braceDepth = 1
      let pendingJsDoc: JsDoc = { comment: '' }

      while (i < lines.length && braceDepth > 0) {
        const memberLine = lines[i]!.trim()

        for (const ch of memberLine) {
          if (ch === '{') braceDepth++
          if (ch === '}') braceDepth--
        }
        if (braceDepth <= 0) break

        if (
          !memberLine ||
          memberLine.startsWith('[') ||
          memberLine.startsWith('//')
        ) {
          i++
          continue
        }

        // JSDoc block
        if (memberLine.startsWith('/**')) {
          const jsDocLines = [lines[i]]
          if (!memberLine.endsWith('*/')) {
            while (
              i + 1 < lines.length &&
              !lines[i + 1]!.trim().endsWith('*/')
            ) {
              i++
              jsDocLines.push(lines[i])
            }
            i++
            jsDocLines.push(lines[i])
          }
          pendingJsDoc = parseJsDoc(jsDocLines.join('\n'))
          i++
          continue
        }

        // Property signature. The type may continue on following lines — a
        // union Prettier wrapped past 80 columns puts nothing after the colon,
        // and each arm arrives as its own `| 'x'` line. Requiring the type on
        // the same line silently dropped such props: `Box.justify` was fully
        // implemented and typed, yet absent from every generated `llms.txt`,
        // so anyone reading the docs concluded the prop did not exist.
        const propMatch = memberLine.match(/^(\w+)(\?)?:\s*(.*)$/)
        if (propMatch) {
          let type = propMatch[3]!.trim()

          // Continuation lines are the wrapped union arms. Stop at the next
          // member, JSDoc, or the interface's closing brace.
          if (!type || type.endsWith('|')) {
            const parts = type ? [type.replace(/\|$/, '').trim()] : []
            while (i + 1 < lines.length) {
              const next = lines[i + 1]!.trim()
              if (!next.startsWith('|')) break
              parts.push(next.replace(/^\|\s*/, ''))
              i++
            }
            type = parts.filter(Boolean).join(' | ')
          }

          members.push({
            name: propMatch[1]!,
            optional: !!propMatch[2],
            type: simplifyType(type),
            comment: pendingJsDoc.comment,
            defaultValue: pendingJsDoc.defaultValue,
          })
          pendingJsDoc = { comment: '' }
        }

        i++
      }

      result.interfaces.push({
        name,
        comment: jsDoc.comment,
        extends: extendsArr,
        members,
      })
      i++
      continue
    }

    i++
  }

  return result
}

/**
 * A component whose folder only re-exports. The parser reads declarations, so
 * it needs the folder that declares the props.
 */
const DECLARED_IN: Record<string, string> = {
  portal: path.join(ROOT, 'packages/core/src/portal'),
}

function parseComponentDir(dirName: string): ParseResult {
  const dir = DECLARED_IN[dirName] ?? path.join(COMPONENTS_SRC, dirName)
  const files = fs
    .readdirSync(dir)
    .filter(
      (f) =>
        (f.endsWith('.ts') || f.endsWith('.tsx')) &&
        !f.includes('.test.') &&
        f !== 'styles.ts',
    )

  const allInterfaces: InterfaceInfo[] = []
  const allTypeAliases: TypeAliasInfo[] = []

  for (const file of files) {
    const content = fs.readFileSync(path.join(dir, file), 'utf-8')
    const { interfaces, typeAliases } = parseTypeSource(content)
    allInterfaces.push(...interfaces)
    allTypeAliases.push(...typeAliases)
  }

  return { interfaces: allInterfaces, typeAliases: allTypeAliases }
}

// ============================================================
// Formatting Helpers
// ============================================================

// `keyof <ThemeType>` expanded to its literal members. A prop whose type is
// derived from a theme type (TypographyVariant is `keyof Typography`) would
// otherwise reach consumers as the bare alias text, which tells an agent
// reading node_modules nothing about the accepted values. Keys are read from
// the declaration of the theme, so this cannot drift from it.
function themeTypeKeys(typeName: string): string[] | null {
  const source = fs.readFileSync(
    path.join(ROOT, 'packages/material3/src/theme/types.ts'),
    'utf-8',
  )
  const decl = source.match(
    new RegExp(`export type ${typeName} = \\{([\\s\\S]*?)\\n\\}`),
  )
  if (!decl) return null
  const keys = [...decl[1]!.matchAll(/^\s{2}(\w+)[?]?:/gm)].map((m) => m[1]!)
  return keys.length > 0 ? keys : null
}

function resolveTypeAlias(type: string, aliases: TypeAliasInfo[]): string {
  const alias = aliases.find((a) => a.name === type)
  const resolved = alias ? alias.type : type

  const keyofMatch = resolved.match(/^keyof (\w+)$/)
  if (keyofMatch) {
    const keys = themeTypeKeys(keyofMatch[1]!)
    if (keys) return keys.map((k) => `'${k}'`).join(' | ')
  }

  return resolved
}

function formatInheritsNote(ext: string): string | null {
  if (ext.startsWith('Omit<')) {
    const match = ext.match(/Omit<(\w+), (.+)>/)
    if (match) {
      const base = match[1]
      const omitted = match[2]!
        .split('|')
        .map((s) => s.trim().replace(/['"]/g, ''))
        .join('`, `')
      return `- Inherits \`${base}\` (except \`${omitted}\`)`
    }
  }
  if (
    ext === 'ViewProps' ||
    ext === 'PropsWithChildren' ||
    ext.startsWith('Omit<TextProps') ||
    ext.startsWith('Omit<ViewProps')
  ) {
    return `- Inherits \`${ext}\``
  }
  return null
}

function formatPropsSection(
  iface: InterfaceInfo,
  aliases: TypeAliasInfo[],
): string {
  let output = 'Props:\n'

  for (const member of iface.members) {
    const resolved = simplifyType(resolveTypeAlias(member.type, aliases))
    const opt = member.optional ? '?' : ''
    let line = `- \`${member.name}${opt}: ${resolved}\``

    if (member.defaultValue && member.comment) {
      line += ` — Default: \`${member.defaultValue}\`. ${member.comment}`
    } else if (member.defaultValue) {
      line += ` — Default: \`${member.defaultValue}\``
    } else if (member.comment) {
      line += ` — ${member.comment}`
    }

    output += line + '\n'
  }

  for (const ext of iface.extends) {
    const note = formatInheritsNote(ext)
    if (note) output += note + '\n'
  }

  return output
}

function formatSubInterface(
  iface: InterfaceInfo,
  aliases: TypeAliasInfo[],
  heading: string,
  description?: string,
): string {
  let output = heading + '\n'
  if (description) output += '\n' + description + '\n'
  output += '\n' + formatPropsSection(iface, aliases)
  return output
}

// ============================================================
// Component Metadata
// ============================================================

const COMPONENT_ORDER = [
  'typography',
  'button',
  'button-group',
  'split-button',
  'icon-button',
  'icon',
  'fab',
  'fab-menu',
  'appbar',
  'bottom-app-bar',
  'toolbar',
  'card',
  'chip',
  'checkbox',
  'radio',
  'switch',
  'text-field',
  'search-bar',
  'search-view',
  'layout',
  'divider',
  'list',
  'keyboard-avoiding-wrapper',
  'portal',
  'dialog',
  'bottom-sheet',
  'side-sheet',
  'snackbar',
  'menu',
  'tooltip',
  'tabs',
  'carousel',
  'navigation-bar',
  'navigation-rail',
  'navigation-drawer',
  'avatar',
  'badge',
  'slider',
  'progress',
  'loading-indicator',
  'skeleton',
]

const COMPONENT_NAMES: Record<string, string> = {
  typography: 'Typography',
  button: 'Button',
  'button-group': 'ButtonGroup',
  'split-button': 'SplitButton',
  'icon-button': 'IconButton',
  icon: 'Icon',
  fab: 'FAB',
  'fab-menu': 'FABMenu',
  appbar: 'AppBar',
  'bottom-app-bar': 'BottomAppBar',
  toolbar: 'Toolbar',
  card: 'Card',
  chip: 'Chip',
  checkbox: 'Checkbox',
  radio: 'Radio',
  switch: 'Switch',
  'text-field': 'TextField',
  'search-bar': 'SearchBar',
  'search-view': 'SearchView',
  layout: 'Layout Components',
  divider: 'Divider',
  list: 'List',
  'keyboard-avoiding-wrapper': 'KeyboardAvoidingWrapper',
  portal: 'Portal',
  dialog: 'Dialog',
  'bottom-sheet': 'BottomSheet',
  'side-sheet': 'SideSheet',
  snackbar: 'Snackbar',
  menu: 'Menu',
  tooltip: 'Tooltip',
  tabs: 'Tabs',
  carousel: 'Carousel',
  'navigation-bar': 'NavigationBar',
  'navigation-rail': 'NavigationRail',
  'navigation-drawer': 'NavigationDrawer',
  avatar: 'Avatar',
  badge: 'Badge',
  slider: 'Slider',
  progress: 'Progress',
  'loading-indicator': 'LoadingIndicator',
  skeleton: 'Skeleton',
}

const COMPONENT_EXAMPLES: Record<string, string> = {
  typography: `\`\`\`tsx
import { Typography } from '@rootnative/material3/typography'

<Typography variant="headlineMedium" color="#333">Hello</Typography>
\`\`\``,

  button: `\`\`\`tsx
import { Button } from '@rootnative/material3/button'
import { Link } from 'expo-router'

<Button variant="filled" leadingIcon="plus" onPress={handlePress}>Create</Button>
<Button variant="outlined">Cancel</Button>
<Button variant="tonal" containerColor="#E8DEF8" contentColor="#1D192B">Custom</Button>

// A toggle: selected + onSelectedChange (controlled) or defaultSelected
// (uncontrolled). The text variant has no toggle.
<Button leadingIcon="format-bold" selected={isBold} onSelectedChange={setIsBold}>Bold</Button>

// A link: Link from expo-router gives the button role="link" and href, so the
// web renders <a href>, which a crawler follows. hrefAttrs opens a new tab.
<Link href="https://github.com/rootnative" asChild>
  <Button variant="text" hrefAttrs={{ target: '_blank', rel: 'noopener' }}>GitHub</Button>
</Link>
\`\`\``,

  'button-group': `\`\`\`tsx
import { ButtonGroup } from '@rootnative/material3/button-group'

// Single-select connected group (replaces deprecated MD3 segmented button).
<ButtonGroup
  variant="connected"
  selectionMode="single"
  value={alignment}
  onValueChange={setAlignment}
  items={[
    { value: 'left', label: 'Left', leadingIcon: 'format-align-left' },
    { value: 'center', label: 'Center', leadingIcon: 'format-align-center' },
    { value: 'right', label: 'Right', leadingIcon: 'format-align-right' },
  ]}
/>

// Multi-select standard group.
<ButtonGroup
  variant="standard"
  selectionMode="multiple"
  value={formatting}
  onValueChange={setFormatting}
  items={[
    { value: 'bold', label: 'Bold', leadingIcon: 'format-bold' },
    { value: 'italic', label: 'Italic', leadingIcon: 'format-italic' },
  ]}
/>

// Action-only group: no selection state.
<ButtonGroup
  selectionMode="none"
  onItemPress={handleAction}
  items={[
    { value: 'reply', label: 'Reply', leadingIcon: 'reply' },
    { value: 'forward', label: 'Forward', leadingIcon: 'share' },
  ]}
/>
\`\`\``,

  'split-button': `\`\`\`tsx
import { Menu } from '@rootnative/material3/menu'
import { SplitButton } from '@rootnative/material3/split-button'

// The MD3 Expressive split button: a leading button for the main action and
// a trailing icon button that opens a menu of related actions. Both take one
// variant ('filled' | 'tonal' | 'elevated' | 'outlined') and one size.
// The trailing button is fully round while \`expanded\` is true.
<Menu
  visible={open}
  onDismiss={() => setOpen(false)}
  align="end"
  anchor={
    <SplitButton
      leadingIcon="content-save-outline"
      onPress={save}
      expanded={open}
      onExpandedChange={setOpen}
      trailingAccessibilityLabel="More save options"
    >
      Save
    </SplitButton>
  }
>
  <Menu.Item label="Save as" onPress={saveAs} />
  <Menu.Item label="Save all" onPress={saveAll} />
</Menu>

// Uncontrolled: the trailing button keeps its own state.
<SplitButton
  variant="tonal"
  size="medium"
  onPress={send}
  onExpandedChange={setOpen}
  trailingAccessibilityLabel="More send options"
>
  Send
</SplitButton>
\`\`\``,

  'icon-button': `\`\`\`tsx
import { IconButton } from '@rootnative/material3/icon-button'

<IconButton icon="heart" variant="filled" accessibilityLabel="Like" onPress={handleLike} />
<IconButton icon="heart-outline" selectedIcon="heart" selected={liked} variant="tonal" accessibilityLabel="Like" onPress={toggle} />
\`\`\``,

  icon: `\`\`\`tsx
import { Icon } from '@rootnative/material3/icon'

// Renders an IconSource through the theme's iconResolver: 24dp, onSurface by default.
<Icon source="star" />
<Icon source="heart" size={32} color={theme.colors.primary} />

// Decorative by default (hidden from assistive technology). A label exposes it as an image.
<Icon source="wifi-strength-4" accessibilityLabel="Wi-Fi connected" />

// An element renders as is; a render function receives { size, color }.
<Icon source={<MySvg width={24} height={24} />} />
<Icon size={32} source={({ size, color }) => <MySvg width={size} height={size} fill={color} />} />
\`\`\``,

  'fab-menu': `\`\`\`tsx
import { FABMenu } from '@rootnative/material3/fab-menu'

// The MD3 Expressive FAB menu: the FAB opens a list of actions above it and
// turns into a close button. Place it at the bottom end of the screen.
<FABMenu
  icon="plus"
  accessibilityLabel="Actions"
  style={{ position: 'absolute', end: 16, bottom: 16 }}
>
  <FABMenu.Item icon="message-reply-outline" label="Reply" onPress={reply} />
  <FABMenu.Item icon="forward" label="Forward" onPress={forward} />
  <FABMenu.Item icon="archive-outline" label="Archive" onPress={archive} />
</FABMenu>

// Controlled, 80dp, tertiary colors
<FABMenu
  icon="pencil-outline"
  accessibilityLabel="Create"
  size="medium"
  variant="tertiary"
  open={open}
  onOpenChange={setOpen}
>
  <FABMenu.Item icon="note-outline" label="Note" onPress={newNote} />
</FABMenu>
\`\`\``,

  fab: `\`\`\`tsx
import { FAB } from '@rootnative/material3/fab'

// Icon-only: accessibilityLabel is required. Sizes: small 40, baseline 56 (default), medium 80, large 96
<FAB icon="plus" accessibilityLabel="Add" onPress={handleAdd} />
<FAB icon="plus" size="large" variant="tertiary" accessibilityLabel="Add" onPress={handleAdd} />

// Extended: the label is also the accessible name. 56dp at small and baseline, 80 at medium, 96 at large
<FAB icon="pencil-outline" label="Edit" variant="surface" onPress={handleEdit} />
<FAB icon="pencil-outline" label="Edit" size="medium" onPress={handleEdit} />

// Collapses to the icon, the FAB of the same height, while false, for example while a list scrolls
<FAB icon="pencil-outline" label="Compose" expanded={atTop} onPress={handleCompose} />

// Flat: no shadow and no lift on hover, as MD3 places it in a bottom app bar
<FAB icon="plus" variant="secondary" elevated={false} accessibilityLabel="Add" onPress={handleAdd} />
\`\`\``,

  'bottom-app-bar': `\`\`\`tsx
import { BottomAppBar } from '@rootnative/material3/bottom-app-bar'

// MD3 Expressive recommends <Toolbar variant="docked"> in place of this bar.
// BottomAppBar stays, with no change.
// Up to four icon actions at the start, a flat secondary FAB at the end.
// 80dp on surfaceContainer at elevation level 2. A toolbar, not a navigator.
<BottomAppBar
  actions={[
    { icon: 'magnify', accessibilityLabel: 'Search', onPress: search },
    { icon: 'delete-outline', accessibilityLabel: 'Delete', onPress: remove },
  ]}
  fab={{ icon: 'plus', accessibilityLabel: 'Add', onPress: add }}
  insetBottom // adds the safe-area bottom inset below the 80dp bar
/>

// An extended FAB from \`label\`, and a FAB variant other than secondary.
<BottomAppBar fab={{ icon: 'pencil-outline', label: 'Compose', variant: 'tertiary', onPress: compose }} />

// \`leading\` replaces \`actions\` for content they can't build, such as a Menu
// anchor. A standard IconButton there takes the action color; other content
// reads it with useAppBarContentColor().
<BottomAppBar leading={<Menu anchor={<IconButton icon="dots-vertical" accessibilityLabel="More" />}>...</Menu>} />

// Hide on scroll: pass the offset from inertia's useScroll(). The bar moves
// down by its height while the content scrolls down, and back while it scrolls
// up. The content doesn't grow into the space, so place the bar over the
// content and pad the end of the content by the bar height.
const { scrollY, onScroll } = useScroll() // from '@rootnative/inertia'
<Motion.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 80 }}>...</Motion.ScrollView>
<BottomAppBar actions={actions} scrollOffset={scrollY} style={{ position: 'absolute', start: 0, end: 0, bottom: 0 }} />

// Overrides: containerColor (bar), contentColor (action icons). The FAB keeps
// the colors of its variant.
<BottomAppBar containerColor="#FFD8E4" contentColor="#31111D" actions={actions} />
\`\`\``,

  toolbar: `\`\`\`tsx
import { Toolbar } from '@rootnative/material3/toolbar'

// The MD3 Expressive floating toolbar (the default variant): a 64dp pill on
// surfaceContainer at elevation level 3. It sizes to its content and doesn't
// place itself.
// A standard IconButton takes the toolbar colors with no prop.
<Toolbar>
  <IconButton variant="standard" icon="format-bold" accessibilityLabel="Bold" />
  <IconButton variant="standard" icon="format-italic" accessibilityLabel="Italic" />
</Toolbar>

// Vibrant: primaryContainer. A selected standard toggle fills with the
// selected container of the color style (secondaryContainer when standard,
// surfaceContainer when vibrant).
<Toolbar colorStyle="vibrant">
  <IconButton variant="standard" icon="format-bold" accessibilityLabel="Bold" selected={bold} onSelectedChange={setBold} />
</Toolbar>

// Place it over the content: 16dp from the edge of the screen, as MD3 specifies.
<Toolbar style={{ position: 'absolute', bottom: 16, alignSelf: 'center' }}>...</Toolbar>

// Vertical: the items in a column, in a pill 64dp wide. MD3 puts it 24dp from
// the side of the screen. On the web it sets aria-orientation="vertical".
<Toolbar orientation="vertical">
  <IconButton variant="standard" icon="pencil-outline" accessibilityLabel="Draw" selected={tool === 'draw'} onSelectedChange={() => setTool('draw')} />
  <IconButton variant="standard" icon="eraser" accessibilityLabel="Erase" selected={tool === 'erase'} onSelectedChange={() => setTool('erase')} />
</Toolbar>

// Docked: a full-width 64dp bar at the bottom edge, with no corner and no
// shadow. MD3 recommends it in place of the bottom app bar. The items are
// spaced between by default; arrangement="fixed" centres them 32dp apart.
<Toolbar variant="docked" insetBottom>
  <IconButton variant="standard" icon="arrow-left" accessibilityLabel="Back" />
  <IconButton variant="standard" icon="share-variant" accessibilityLabel="Share" />
</Toolbar>

// Expand and collapse: leading and trailing show only while expanded. The
// children are the middle content, which always shows.
<Toolbar
  expanded={expanded}
  leading={<IconButton variant="standard" icon="undo" accessibilityLabel="Undo" />}
  trailing={<IconButton variant="standard" icon="dots-vertical" accessibilityLabel="More" />}
>
  <IconButton variant="standard" icon="pencil" accessibilityLabel="Edit" />
</Toolbar>

// A FAB beside the toolbar (secondaryContainer, or tertiaryContainer when
// vibrant). Collapsed, the toolbar closes toward the FAB and the FAB grows from
// 56dp to 80dp. fab is a type error together with leading or trailing.
<Toolbar
  expanded={expanded}
  fab={{ icon: 'plus', accessibilityLabel: 'New', onPress: create }}
  fabPosition="end" // the default; 'start' puts it before the toolbar
>
  <IconButton variant="standard" icon="pencil" accessibilityLabel="Edit" />
</Toolbar>

// Hide on scroll: pass the offset from inertia's useScroll(). A floating
// toolbar leaves by hideEdge ('bottom' by default, 'end' when vertical): its
// size + 16dp (24dp vertical) + the safe-area inset of that edge. A docked
// toolbar moves down by its height. The content doesn't move, so place the
// toolbar over it. With a screen reader on, the toolbar stays.
const { scrollY, onScroll } = useScroll() // from '@rootnative/inertia'
<Motion.ScrollView onScroll={onScroll} scrollEventThrottle={16}>...</Motion.ScrollView>
<Toolbar scrollOffset={scrollY} style={{ position: 'absolute', bottom: 16, alignSelf: 'center' }}>...</Toolbar>

// Overrides: containerColor (toolbar), contentColor (icons that aren't selected).
<Toolbar containerColor="#FFD8E4" contentColor="#31111D">...</Toolbar>
\`\`\``,

  appbar: `\`\`\`tsx
import { AppBar, useAppBarContentColor } from '@rootnative/material3/appbar'

<AppBar title="Home" variant="small" />
<AppBar title="Details" canGoBack onBackPress={router.back} insetTop />
<AppBar title="About" canGoBack navigationIcon="close" onBackPress={router.back} />
// One line under the title; a medium bar grows from 112 to 136dp for it
<AppBar title="Processes" subtitle="The list updates every 3 seconds." variant="medium" />
<AppBar title="Settings" variant="center-aligned" actions={[
  { icon: 'magnify', accessibilityLabel: 'Search', onPress: onSearch },
  { icon: 'dots-vertical', accessibilityLabel: 'More', onPress: onMore },
]} />

// A standard IconButton in a slot takes the slot's icon color, and its hover
// and press layers derive from it. leading: the title color. trailing:
// onSurfaceVariant on the surface schemes, the title color on primary and
// primaryContainer. contentColor replaces both. A selected toggle keeps
// primary. Content that a Portal renders, such as the open menu, doesn't.
<AppBar title="Notes" colorScheme="primary" trailing={
  <Menu align="end" anchor={
    <IconButton icon="dots-vertical" variant="standard" accessibilityLabel="More options" />
  }>
    <Menu.Item label="Settings" onPress={openSettings} />
  </Menu>
} />

// Other custom content reads the slot color. It is undefined outside the slots.
function SyncState() {
  const color = useAppBarContentColor()
  return <Icon source="cloud-check-outline" color={color} accessibilityLabel="Synced" />
}
\`\`\``,

  card: `\`\`\`tsx
import { Card } from '@rootnative/material3/card'

// Region slots carry the MD3 spacing. Card itself applies no padding.
<Card variant="elevated">
  <Card.Media height={160}>
    <Image source={{ uri }} resizeMode="cover" />
  </Card.Media>
  <Card.Content>
    <Typography variant="titleMedium">Title</Typography>
    <Typography variant="bodyMedium">Supporting text.</Typography>
  </Card.Content>
  <Card.Actions>
    <Button variant="text" onPress={handleShare}>Share</Button>
  </Card.Actions>
</Card>

// Raw children still work and stay unpadded. You own the spacing.
<Card variant="outlined" onPress={handlePress}>{children}</Card>
\`\`\``,

  chip: `\`\`\`tsx
import { Chip } from '@rootnative/material3/chip'

<Chip variant="assist" leadingIcon="calendar">Today</Chip>
<Chip variant="filter" selected={isSelected} onPress={toggle}>Active</Chip>
<Chip variant="input" avatar={<Avatar />} onClose={handleRemove}>John</Chip>
<Chip variant="suggestion" onPress={handleSuggest}>Try this</Chip>
\`\`\``,

  checkbox: `\`\`\`tsx
import { Checkbox } from '@rootnative/material3/checkbox'

<Checkbox value={checked} onValueChange={setChecked} />
\`\`\``,

  radio: `\`\`\`tsx
import { Radio } from '@rootnative/material3/radio'

<Radio value={selected} onValueChange={setSelected} />
\`\`\``,

  switch: `\`\`\`tsx
import { Switch } from '@rootnative/material3/switch'

<Switch value={on} onValueChange={setOn} />
<Switch value={on} onValueChange={setOn} selectedIcon="check" unselectedIcon="close" />
\`\`\``,

  'text-field': `\`\`\`tsx
import { TextField } from '@rootnative/material3/text-field'

<TextField label="Email" variant="outlined" value={email} onChangeText={setEmail} />
<TextField label="Password" variant="filled" error errorText="Required" />
<TextField label="Search" leadingIcon="magnify" trailingIcon="close" onTrailingIconPress={clear} />
\`\`\``,

  'search-bar': `\`\`\`tsx
import { SearchBar } from '@rootnative/material3/search-bar'

// MD3 search bar: 56dp pill, leading search icon, clear button while it holds text.
<SearchBar placeholder="Search mail" value={query} onChangeText={setQuery} onSearch={runSearch} />

// Navigation icon as the leading button, plus trailing icon actions.
<SearchBar
  placeholder="Search"
  leadingIcon="menu"
  onLeadingIconPress={openDrawer}
  leadingIconAccessibilityLabel="Open menu"
  actions={[{ icon: 'microphone', accessibilityLabel: 'Voice search', onPress: listen }]}
/>

// Custom trailing content, such as an avatar.
<SearchBar placeholder="Search" trailing={<Avatar size="extraSmall" label="JD" />} />

// A bar that opens a SearchView: one button, read-only input.
<SearchBar placeholder="Search" value={query} onPress={() => setOpen(true)} />
\`\`\``,

  'search-view': `\`\`\`tsx
import { SearchView } from '@rootnative/material3/search-view'

// MD3 search view: the panel that opens from a SearchBar. Full screen on a
// compact window, docked on a wider one. Renders through Portal.
const anchorRef = useRef<View>(null)

<View ref={anchorRef}>
  <SearchBar placeholder="Search mail" value={query} onPress={() => setOpen(true)} />
</View>
<SearchView
  visible={open}
  onDismiss={() => setOpen(false)}
  anchor={anchorRef}
  placeholder="Search mail"
  value={query}
  onChangeText={setQuery}
  onSearch={(text) => { runSearch(text); setOpen(false) }}
>
  <List>{suggestions.map((s) => <ListItem key={s} headlineText={s} onPress={() => pick(s)} />)}</List>
</SearchView>
\`\`\``,

  divider: `\`\`\`tsx
import { Divider } from '@rootnative/material3/divider'

// Full-bleed 1dp rule
<Divider />

// Leading inset: \`true\` is the MD3 list inset (56dp), or pass dp
<Divider insetStart />
<Divider insetStart={16} insetEnd={16} />

// Vertical: stretches to the height of its row
<Row>
  <Text>Left</Text>
  <Divider orientation="vertical" />
  <Text>Right</Text>
</Row>

// Thickness / color overrides
<Divider thickness={2} containerColor="#B00020" />
\`\`\``,

  list: `\`\`\`tsx
import { List, ListItem, ListDivider } from '@rootnative/material3/list'

<List>
  <ListItem headlineText="Title" supportingText="Subtitle" onPress={handlePress} />
  <ListDivider />
  <ListItem
    headlineText="With Icon"
    leadingContent={<Icon name="star" />}
    trailingContent={<Switch value={on} onValueChange={setOn} />}
  />
</List>
\`\`\``,

  'keyboard-avoiding-wrapper': `\`\`\`tsx
import { KeyboardAvoidingWrapper } from '@rootnative/material3/keyboard-avoiding-wrapper'

<KeyboardAvoidingWrapper>
  <TextField label="Name" />
  <TextField label="Email" />
</KeyboardAvoidingWrapper>
\`\`\``,

  portal: `\`\`\`tsx
import { Portal, PortalHost, PORTAL_LAYERS } from '@rootnative/material3/portal'

// Mount once at the app root, inside ThemeProvider
<PortalHost>
  <App />
</PortalHost>

// Anywhere below it: renders into the host's overlay layer
{open ? (
  <Portal priority={PORTAL_LAYERS.dialog}>
    <MyDialog onDismiss={close} />
  </Portal>
) : null}

// Scope overlays to part of the tree with a named host
<PortalHost name="sheet-area" />
<Portal hostName="sheet-area">
  <MySheet />
</Portal>
\`\`\``,

  dialog: `\`\`\`tsx
import { Dialog } from '@rootnative/material3/dialog'
import { Button } from '@rootnative/material3/button'

// Requires a <PortalHost> at the app root. Slots may be written in any order —
// Dialog places them in MD3 order itself.
<Dialog visible={open} onDismiss={close}>
  <Dialog.Icon icon="alert-circle-outline" />
  <Dialog.Title>Delete file?</Dialog.Title>
  <Dialog.Content>This cannot be undone.</Dialog.Content>
  <Dialog.Actions>
    <Button variant="text" onPress={close}>Cancel</Button>
    <Button variant="text" onPress={confirm}>Delete</Button>
  </Dialog.Actions>
</Dialog>

// Only an action closes it. The scrim and Android back don't dismiss it.
<Dialog visible={open} onDismiss={close} dismissable={false}>…</Dialog>

// Full-screen: Dialog builds the header (close button + title + actions)
<Dialog visible={open} variant="fullscreen" onDismiss={close}>
  <Dialog.Title>Edit profile</Dialog.Title>
  <Dialog.Actions><Button variant="text" onPress={save}>Save</Button></Dialog.Actions>
  <Dialog.Content><ProfileForm /></Dialog.Content>
</Dialog>
\`\`\``,

  'bottom-sheet': `\`\`\`tsx
import { BottomSheet } from '@rootnative/material3/bottom-sheet'

// Requires a <PortalHost> at the app root. Content-sized, drag the handle
// down (or tap the scrim / Android back) to dismiss. On iOS and Android it
// lays out above the on-screen keyboard: no KeyboardAvoidingView needed.
<BottomSheet visible={open} onDismiss={close}>
  <ShareActions />
</BottomSheet>

// Snap points: dp numbers or percentages of the portal host's height.
// Indices are ascending by resolved height; below the lowest one, a
// release dismisses. Scrollable content brings its own ScrollView. The
// drag gesture is on the handle, so the two never conflict.
<BottomSheet
  visible={open}
  onDismiss={close}
  snapPoints={['50%', '90%']}
  onSnapIndexChange={setIndex}
>
  <ScrollView><Places /></ScrollView>
</BottomSheet>

// Standard sheet: no scrim, screen behind stays interactive
<BottomSheet visible={open} onDismiss={close} variant="standard">…</BottomSheet>

// Only an action closes it. A drag springs back, and the scrim does nothing.
<BottomSheet visible={open} onDismiss={close} dismissable={false}>…</BottomSheet>
\`\`\``,

  'side-sheet': `\`\`\`tsx
import { SideSheet } from '@rootnative/material3/side-sheet'

// Modal (default): renders through Portal behind a 32% scrim and slides in
// from the end edge (the right edge in LTR). The close button, a scrim press,
// Android back and Escape call onDismiss. Needs a root PortalHost.
<SideSheet
  visible={open}
  onDismiss={() => setOpen(false)}
  headline="Filters"
  actions={
    <>
      <Button onPress={apply}>Save</Button>
      <Button variant="outlined" onPress={() => setOpen(false)}>Cancel</Button>
    </>
  }
>
  <FilterForm />  {/* scrolls between the header and the actions */}
</SideSheet>

// A second level: onBack adds a back button before the headline.
<SideSheet visible={open} onDismiss={close} headline="Price" onBack={showFilters}>…</SideSheet>

// edge="start" enters from the start edge. detached adds a 16dp margin and
// rounds all four corners. width sets the width and the slide distance.
<SideSheet visible={open} onDismiss={close} edge="start" detached width={320}>…</SideSheet>

// Standard: renders in place, beside the main content, which stays
// interactive. Put it in a row. onDismiss is optional and only drives the
// close button; the type rejects the other modal props.
<View style={{ flex: 1, flexDirection: 'row' }}>
  <MainContent style={{ flex: 1 }} />
  <Divider orientation="vertical" />
  {open ? (
    <SideSheet variant="standard" headline="Details" onDismiss={() => setOpen(false)}>
      <Details />
    </SideSheet>
  ) : null}
</View>
\`\`\``,

  snackbar: `\`\`\`tsx
import {
  SnackbarProvider,
  snackbarOffsetFor,
  useSnackbar,
  useSnackbarOffset,
} from '@rootnative/material3/snackbar'
import { FAB_SIZES } from '@rootnative/material3/fab'
import { NAVIGATION_BAR_HEIGHT } from '@rootnative/material3/navigation-bar'

// Mount once, inside <ThemeProvider> and inside <PortalHost>.
// \`bottomOffset\` is the app-wide default. Use it when every screen has the
// same bars at the bottom. The layer already adds its own 16dp margin and the
// safe-area inset, so don't include either in the number.
<PortalHost>
  <SnackbarProvider bottomOffset={0}>
    <App />
  </SnackbarProvider>
</PortalHost>

// When only SOME screens carry a FAB, raise the offset from the screen that
// owns it instead. It applies while that screen is mounted and reverts on
// unmount, so the constant lives next to the component that determines it.
function ComposeScreen() {
  useSnackbarOffset(snackbarOffsetFor(FAB_SIZES.baseline))   // 56 + 16 = 72
  return <FAB icon="plus" accessibilityLabel="Compose" onPress={compose} />
}

// A bar sits on the bottom edge, so its height is the offset as it is. Not
// through snackbarOffsetFor: that adds a FAB's 16dp margin (a 32dp gap).
// BOTTOM_APP_BAR_HEIGHT does the same for a BottomAppBar.
function BottomNav() {
  useSnackbarOffset(NAVIGATION_BAR_HEIGHT)                    // 80
  return <NavigationBar items={destinations} value={tab} onValueChange={setTab} />
}

// Imperative only: there is no <Snackbar visible> component.
const snackbar = useSnackbar()

snackbar.show({ message: 'Photo saved' })                      // 4s
snackbar.show({ message: 'Saved', duration: 'long' })          // 10s

// An action makes it indefinite by default
snackbar.show({ message: 'Message deleted', actionLabel: 'Undo', onAction: undo })

// Indefinite with no action needs a way out
snackbar.show({ message: 'Offline', duration: 'indefinite', showCloseIcon: true })

// One at a time, FIFO. \`replace\` jumps the visible one.
const id = snackbar.show({ message: 'First' })
snackbar.show({ message: 'Urgent', replace: true })
snackbar.hide(id)   // specific, visible or queued
snackbar.hide()     // whatever is visible
snackbar.clear()    // visible + queue
\`\`\``,

  menu: `\`\`\`tsx
import { Menu } from '@rootnative/material3/menu'
import { Divider } from '@rootnative/material3/divider'

// Self-managing: no \`visible\` prop. Menu hooks the anchor's press to open and
// closes on an outside press, an item press, or Android back. The anchor must
// be a single element that accepts \`onPress\`; its own onPress still fires.
<Menu align="end" anchor={<IconButton icon="dots-vertical" accessibilityLabel="More" />}>
  <Menu.Item label="Edit" leadingIcon="pencil-outline" onPress={edit} />
  <Menu.Item label="Duplicate" leadingIcon="content-copy" onPress={duplicate} />
  <Divider />
  <Menu.Item label="Delete" leadingIcon="trash-can-outline" contentColor={theme.colors.error} onPress={del} />
</Menu>

// Controlled: you own visibility, and Menu never toggles itself.
<Menu
  visible={open}
  onDismiss={() => setOpen(false)}
  anchor={<Button onPress={() => setOpen(true)}>Sort</Button>}
>
  {/* selected draws the MD3 selected item and sets aria-checked;
      closeOnPress={false} keeps the menu open while you choose */}
  <Menu.Item label="Name" selected={sort === 'name'} closeOnPress={false} onPress={() => setSort('name')} />
  <Menu.Item label="Size" selected={sort === 'size'} closeOnPress={false} onPress={() => setSort('size')} />
  <Divider />
  {/* checked is an on/off setting; flip it in onPress */}
  <Menu.Item label="Show hidden files" checked={showHidden} closeOnPress={false} onPress={() => setShowHidden(!showHidden)} />
</Menu>

// The MD3 Expressive vertical menu: a 16dp corner, items 4dp in from the edge,
// 12dp outer corners on the first and the last item, and a tertiaryContainer
// selection. The menu sets each item's corners from its place, so pass the
// items directly, in an array, or in a fragment.
<Menu variant="vertical" anchor={anchor}>
  <Menu.Item label="Edit" leadingIcon="pencil-outline" onPress={edit} />
  <Menu.Item label="Delete" leadingIcon="trash-can-outline" onPress={del} />
</Menu>

// Groups, in a vertical menu only. Two or more groups each get their own
// surface, 2dp apart, and the menu surface is a clear column. The label is the
// group name for a screen reader. Children outside a Menu.Group form a group
// of their own.
<Menu variant="vertical" anchor={anchor}>
  <Menu.Group label="Sort by">
    <Menu.Item label="Name" selected={sort === 'name'} closeOnPress={false} onPress={() => setSort('name')} />
    <Menu.Item label="Size" selected={sort === 'size'} closeOnPress={false} onPress={() => setSort('size')} />
  </Menu.Group>
  <Menu.Group>
    <Menu.Item label="Show hidden files" checked={showHidden} closeOnPress={false} onPress={() => setShowHidden(!showHidden)} />
  </Menu.Group>
</Menu>

// colorStyle="vibrant", in a vertical menu only: the groups on tertiaryContainer
// with onTertiaryContainer content, and a selected item on tertiary.
<Menu variant="vertical" colorStyle="vibrant" anchor={anchor}>
  <Menu.Item label="Edit" leadingIcon="pencil-outline" onPress={edit} />
  <Menu.Item label="Pin" leadingIcon="pin-outline" checked={pinned} onPress={togglePin} />
</Menu>

// A vertical item also takes supportingText (bodyMedium, under the label) and
// selectedLeadingIcon, the leading icon while it is selected or checked. With
// no leadingIcon, the selected icon grows in and fades in. A baseline menu
// ignores both and warns in dev.
<Menu variant="vertical" anchor={anchor}>
  <Menu.Item label="Name" selected={sort === 'name'} selectedLeadingIcon="check" onPress={() => setSort('name')} />
  <Menu.Item label="Archive" leadingIcon="archive-outline" supportingText="Hide it from the list" onPress={archive} />
</Menu>

// Placement is a preference: a menu that doesn't fit flips to the roomier side,
// shifts back inside the screen margin horizontally, and scrolls when capped.
// \`align\` is logical: 'start' is the left edge in LTR and the right edge in RTL.
<Menu side="top" align="center" offset={8} anchor={anchor}>…</Menu>

// Item anatomy
<Menu.Item label="New window" leadingIcon="window-maximize" trailingText="⌘N" />
<Menu.Item label="Open recent" leadingIcon="history" trailingIcon="chevron-right" />
<Menu.Item label="Paste" disabled />
\`\`\``,

  tooltip: `\`\`\`tsx
import { Tooltip } from '@rootnative/material3/tooltip'

// Plain: hover on the web, long press on touch, down again after 1.5s. The anchor
// must accept \`onLongPress\` (every Root Native pressable does); its own
// onLongPress still fires. A press on the anchor hides the tooltip.
<Tooltip anchor={<IconButton icon="heart-outline" accessibilityLabel="Favourite" />}>
  Add to favourites
</Tooltip>

// Placement is a preference: a tooltip that doesn't fit flips to the roomier
// side and shifts back inside the screen margin. \`align\` is logical —
// 'start' is the left edge in LTR, the right edge in RTL.
<Tooltip side="bottom" align="start" offset={8} anchor={anchor}>Move to archive</Tooltip>

// duration={0} keeps a plain tooltip up until a hover out or a press.
<Tooltip duration={0} anchor={anchor}>Stays up</Tooltip>

// Rich: subhead + actions, persistent until an outside press, an action, or
// Android back. \`subhead\`/\`actions\` are ignored by the plain variant.
<Tooltip
  variant="rich"
  subhead="Rich tooltip"
  actions={<Button variant="text" onPress={learnMore}>Learn more</Button>}
  anchor={<IconButton icon="information-outline" accessibilityLabel="About sync" />}
>
  Rich tooltips bring attention to a feature that warrants a sentence.
</Tooltip>

// Controlled: the anchor stops opening it, but the timeout, an outside press,
// and Android back still report through onDismiss.
<Tooltip visible={open} onDismiss={() => setOpen(false)} anchor={anchor}>Saved</Tooltip>
\`\`\``,

  carousel: `\`\`\`tsx
import { Carousel } from '@rootnative/material3/carousel'
import { useInterpolatedStyle } from '@rootnative/inertia'
import { Motion } from '@rootnative/inertia'

const PLACES = [
  { id: 'a', title: 'Cabin', uri: 'https://example.com/a.jpg' },
  { id: 'b', title: 'Shore', uri: 'https://example.com/b.jpg' },
]

// Multi-browse (default): large, medium and small items that change size
// as they scroll. 205dp tall, items 186dp wide at most, 8dp apart.
<Carousel
  items={PLACES}
  keyExtractor={(place) => place.id}
  contentPadding={16}
  renderItem={({ item }) => (
    <Image source={{ uri: item.uri }} style={{ flex: 1 }} />
  )}
/>

// A label that fades out as the item shrinks
function Place({ item, progress }) {
  const fade = useInterpolatedStyle(progress, { opacity: [0, 1] })
  return (
    <>
      <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} />
      <Motion.View style={[{ padding: 16 }, fade]}>
        <Text>{item.title}</Text>
      </Motion.View>
    </>
  )
}

// Hero: one large item and a 56dp preview of the next one
<Carousel variant="hero" items={PLACES} renderItem={Place} />

// Uncontained: one width, no size change, items run past the edge
<Carousel variant="uncontained" itemWidth={240} items={PLACES} renderItem={Place} />

// Full-screen: vertical, one item per screen. Needs a height.
<Carousel variant="full-screen" style={{ flex: 1 }} items={PLACES} renderItem={Place} />

// Pressable items, a controlled index, and the imperative handle
const ref = useRef<CarouselRef>(null)
<Carousel
  ref={ref}
  items={PLACES}
  index={index}
  onIndexChange={setIndex}
  onItemPress={(place) => open(place)}
  itemAccessibilityLabel={(place) => place.title}
  renderItem={Place}
/>
ref.current?.scrollToIndex(1)
\`\`\`

Items clip to \`shape.cornerExtraLarge\` (28dp) and sit on
\`surfaceContainerHighest\`. The multi-browse and hero layouts follow the
Compose keyline strategy: items mask from both sides around their center,
the last item ends large at the end edge, and the scroll snaps one item to
the first large position. \`onIndexChange\` fires when the first large item
changes: a user scroll reports each item on the way, and a new \`index\` or a
\`scrollToIndex\` call reports only the item that it scrolls to.`,

  tabs: `\`\`\`tsx
import { Tabs } from '@rootnative/material3/tabs'

// A bar, not a navigator: Tabs reports the press, you own the panels/routes.
// Controlled…
<Tabs
  items={[
    { value: 'flights', label: 'Flights' },
    { value: 'trips', label: 'Trips' },
    { value: 'explore', label: 'Explore' },
  ]}
  value={section}
  onValueChange={setSection}
/>

// …or uncontrolled, starting on \`defaultValue\` (falls back to the first item).
<Tabs items={items} defaultValue="trips" onValueChange={load} />

// Primary stacks an icon above the label (64dp) and matches the indicator to
// the label; secondary keeps the icon inline (48dp) with a full-width 2dp one.
<Tabs variant="secondary" items={[{ value: 'a', label: 'Albums', icon: 'album' }]} />

// Scrollable: natural tab widths (min 90dp) instead of an equal split, with the
// active tab scrolled into view. \`edgePadding\` pads before/after the row.
<Tabs scrollable items={manyItems} edgePadding={16} />

// Overrides: containerColor (row), contentColor (inactive), selectedContentColor
// (active), indicatorColor, labelStyle. Disabled items stay at the MD3 38%.
<Tabs items={[{ value: 'x', label: 'Deleted', disabled: true }]} showDivider={false} />
\`\`\``,

  'navigation-bar': `\`\`\`tsx
import { NavigationBar } from '@rootnative/material3/navigation-bar'

// A bar, not a navigator: it reports the press, you own the screens/routes.
// For the system tab bar (Expo Router native tabs): https://rootnative.org/ui/native-tabs/
// MD3 recommends 3–5 destinations. \`selectedIcon\` swaps in while active.
<NavigationBar
  items={[
    { value: 'home', label: 'Home', icon: 'home-outline', selectedIcon: 'home' },
    { value: 'search', label: 'Search', icon: 'magnify' },
    { value: 'library', label: 'Library', icon: 'bookshelf' },
  ]}
  value={destination}
  onValueChange={setDestination}
  insetBottom // adds the safe-area bottom inset below the 80dp bar
/>

// Uncontrolled, starting on \`defaultValue\` (falls back to the first item).
<NavigationBar items={items} defaultValue="search" onValueChange={go} />

// Label modes: 'always' (default), 'selected' (only the active label, faded
// in), 'never' (icons only). The label still names the item for screen readers.
<NavigationBar labelVisibility="selected" items={items} />

// Overrides: containerColor (bar), contentColor (inactive), selectedContentColor
// (active icon+label), indicatorColor (pill), labelStyle. Disabled items stay
// at the MD3 38%.
<NavigationBar indicatorColor="#FFD8E4" items={items} />
\`\`\``,

  'navigation-rail': `\`\`\`tsx
import { NavigationRail } from '@rootnative/material3/navigation-rail'

// A rail, not a navigator: it reports the press, you own the screens/routes.
// Same item shape as NavigationBar, so one array serves both widths.
// MD3 recommends 3–7 destinations. Place it at the start of a full-height row.
<NavigationRail
  items={[
    { value: 'home', label: 'Home', icon: 'home-outline', selectedIcon: 'home' },
    { value: 'search', label: 'Search', icon: 'magnify' },
    { value: 'library', label: 'Library', icon: 'bookshelf', badge: 3 },
  ]}
  value={destination}
  onValueChange={setDestination}
  header={<FAB icon="pencil-outline" accessibilityLabel="Compose" />} // menu button and/or FAB
/>

// Uncontrolled, starting on \`defaultValue\` (falls back to the first item).
<NavigationRail items={items} defaultValue="search" onValueChange={go} />

// \`align\`: 'top' (default) | 'center' | 'bottom'. The header stays at the top.
// \`labelVisibility\`: 'always' | 'selected' | 'never' (indicator grows to a 56dp circle).
<NavigationRail items={items} align="center" labelVisibility="never" />

// Overrides: containerColor (rail), contentColor (inactive), selectedContentColor
// (active icon+label), indicatorColor (pill), labelStyle.
<NavigationRail indicatorColor="#FFD8E4" items={items} />
\`\`\``,

  'navigation-drawer': `\`\`\`tsx
import { NavigationDrawer } from '@rootnative/material3/navigation-drawer'

// Modal (default): renders through Portal behind a 32% scrim, slides in from the
// start edge, closes on scrim press / Android back / Escape, and after a
// destination press (dismissOnSelect). Needs a root PortalHost.
<NavigationDrawer
  visible={open}
  onDismiss={() => setOpen(false)}
  value={route}
  onValueChange={go}
  accessibilityLabel="Main navigation"
>
  <Typography variant="titleLarge" style={{ padding: 16 }}>Mail</Typography>
  <NavigationDrawer.Section headline="Mail">
    <NavigationDrawer.Item value="inbox" label="Inbox" icon="inbox-outline" selectedIcon="inbox" badge={24} />
    <NavigationDrawer.Item value="outbox" label="Outbox" icon="send-outline" />
  </NavigationDrawer.Section>
  <NavigationDrawer.Divider />
  <NavigationDrawer.Section headline="Labels">
    <NavigationDrawer.Item value="family" label="Family" />  {/* icon is optional */}
    <NavigationDrawer.Item value="work" label="Work" disabled />
  </NavigationDrawer.Section>
</NavigationDrawer>

// Standard: renders in place as a permanent 360dp panel. No visible/onDismiss —
// the type rejects every modal prop on it.
<NavigationDrawer variant="standard" value={route} onValueChange={go}>
  <NavigationDrawer.Item value="inbox" label="Inbox" icon="inbox" />
</NavigationDrawer>

// Uncontrolled: \`defaultValue\`, or omit it for no active destination.
<NavigationDrawer visible={open} onDismiss={close} defaultValue="inbox">{items}</NavigationDrawer>
\`\`\``,

  avatar: `\`\`\`tsx
import { Avatar } from '@rootnative/material3/avatar'

<Avatar imageUri="https://example.com/photo.jpg" size="large" />
<Avatar icon="account" size="medium" containerColor="#E8DEF8" />
<Avatar label="JD" size="small" />
<Avatar icon="plus" onPress={handleAdd} accessibilityLabel="Add user" />
\`\`\``,

  badge: `\`\`\`tsx
import { Badge } from '@rootnative/material3/badge'

// No label: a 6dp dot. Give it a label for screen readers.
<Badge accessibilityLabel="New activity">
  <MaterialDesignIcons name="bell-outline" size={24} />
</Badge>

// Label: a 16dp pill. Numbers above max (default 999) render as "999+".
<Badge label={3}>
  <MaterialDesignIcons name="email-outline" size={24} />
</Badge>
<Badge label={1200} max={99}>
  <MaterialDesignIcons name="message-outline" size={24} />
</Badge>

// Hidden badge keeps the anchor layout. No children renders inline.
<Badge label={count} visible={count > 0}>{icon}</Badge>
<Badge label={12} />

// NavigationBar items take \`badge\`: true for a dot, a number or string for a count.
<NavigationBar items={[{ value: 'inbox', label: 'Inbox', icon: 'email-outline', badge: 7 }]} />
\`\`\``,

  slider: `\`\`\`tsx
import { Slider } from '@rootnative/material3/slider'

// Continuous (single thumb)
<Slider value={value} onValueChange={setValue} />

// Discrete (snaps to step, tick marks shown automatically)
<Slider
  value={volume}
  onValueChange={setVolume}
  minimumValue={0}
  maximumValue={100}
  step={10}
/>

// Range (pass a tuple for two thumbs)
<Slider
  value={range}
  onValueChange={setRange}
  minimumValue={0}
  maximumValue={100}
/>

// Centered: the active track fills from the midpoint to the thumb
<Slider value={balance} onValueChange={setBalance} minimumValue={-50} maximumValue={50} centered />

// With start/end icon decorations
<Slider value={vol} onValueChange={setVol} startIcon="volume-low" endIcon="volume-high" />
\`\`\``,

  progress: `\`\`\`tsx
import { LinearProgress, CircularProgress } from '@rootnative/material3/progress'

// Determinate (progress 0..1)
<LinearProgress progress={0.4} />
<CircularProgress progress={0.4} />

// Indeterminate (omit progress)
<LinearProgress />
<CircularProgress />

// Custom sizing / colors
<LinearProgress progress={value} thickness={8} containerColor="#C8E6C9" contentColor="#2E7D32" />
<CircularProgress progress={value} size={56} thickness={5} />

// Wavy (MD3 Expressive): the active indicator is a travelling wave
<LinearProgress progress={value} wavy />
<CircularProgress progress={value} wavy />
\`\`\``,

  'loading-indicator': `\`\`\`tsx
import { LoadingIndicator } from '@rootnative/material3/loading-indicator'

// Indeterminate shape-morph spinner (default)
<LoadingIndicator accessibilityLabel="Loading" />

// Contained (filled circular background)
<LoadingIndicator contained accessibilityLabel="Loading" />

// Determinate (circle -> soft-burst morph as progress advances)
<LoadingIndicator progress={0.6} accessibilityLabel="Loading" />

// Custom size / colors
<LoadingIndicator size={72} contentColor="#00796B" accessibilityLabel="Loading" />
\`\`\``,

  skeleton: `\`\`\`tsx
import { Skeleton } from '@rootnative/material3/skeleton'

// One line of text (100% wide, 16dp tall, pulsing)
<Skeleton />
<Skeleton width="70%" />

// Match the content it stands in for
<Skeleton shape="circle" width={40} height={40} />  // avatar
<Skeleton height={160} />                           // image
<Skeleton shape="rectangle" width={96} height={48} />

// Static block / custom color
<Skeleton animated={false} />
<Skeleton containerColor="#E8DEF8" />
\`\`\`

The block reads \`surfaceContainerHighest\` and pulses with a repeating timing
loop from \`theme.motion.durationExtraLong4\` + \`theme.motion.easingStandard\`.
It is hidden from the accessibility tree — announce loading on the container.
Under reduced motion, the block doesn't pulse.`,
}

// ============================================================
// Component Section Generator
// ============================================================

function generateComponentSection(dirName: string): string {
  const { interfaces, typeAliases } = parseComponentDir(dirName)
  const displayName = COMPONENT_NAMES[dirName]
  const example = COMPONENT_EXAMPLES[dirName]

  // --- Layout: multiple sub-components ---
  if (dirName === 'layout') {
    let output = `### ${displayName}\n\n`

    const layoutEntries: {
      title: string
      desc: string
      example: string
      ifaceName: string
    }[] = [
      {
        title: '#### Layout',
        desc: 'Full-screen safe area wrapper.',
        example: `\`\`\`tsx
import { Layout } from '@rootnative/material3/layout'

<Layout>{children}</Layout>
<Layout immersive>{/* No safe area insets */}</Layout>
<Layout edges={['top', 'bottom']}>{children}</Layout>
\`\`\``,
        ifaceName: 'LayoutProps',
      },
      {
        title: '#### Box',
        desc: 'Base layout primitive with spacing shorthand props.',
        example: `\`\`\`tsx
import { Box } from '@rootnative/material3/layout'

<Box p="md" bg={theme.colors.surface}>{children}</Box>
<Box px="lg" py="sm" gap="md">{children}</Box>
\`\`\``,
        ifaceName: 'BoxProps',
      },
      {
        title: '#### Row',
        desc: 'Horizontal flex container (extends Box).',
        example: `\`\`\`tsx
import { Row } from '@rootnative/material3/layout'

<Row gap="sm" align="center">{children}</Row>
<Row wrap>{/* Wraps to next line */}</Row>
\`\`\``,
        ifaceName: 'RowProps',
      },
      {
        title: '#### Column',
        desc: 'Vertical flex container (extends Box). `align` maps to flexbox `alignItems`, so `align="center"` sizes each child to its own content rather than stretching it. A wrapper you insert between the Column and a child — an animation layer, most often — becomes the aligned child, so a block that centres its own text or lays out its own row collapses to that text. Give the wrapper `alignSelf: \'stretch\'`. `Row` does the same on its cross axis, where `align` controls height.',
        example: `\`\`\`tsx
import { Column } from '@rootnative/material3/layout'

<Column gap="md">{children}</Column>

// align="center" sizes children to their content. A wrapper needs
// alignSelf: 'stretch' to give its own child the full width back.
<Column align="center">
  <Motion.View style={{ alignSelf: 'stretch' }}>
    <Typography variant="displayMedium">Centred heading</Typography>
  </Motion.View>
</Column>
\`\`\``,
        ifaceName: 'ColumnProps',
      },
      {
        title: '#### Container',
        desc: 'Centred Column with a maximum width (extends Column). `width` names a breakpoint band, and the Container stops growing at the lower bound of that band: `medium` (default) 600dp, `expanded` 840, `large` 1200, `extraLarge` 1600. Below that width it fills its parent. The limit includes the padding. Use it as the one child of a ScrollView, with the screen padding on it, so every screen shares one content column.',
        example: `\`\`\`tsx
import { Container } from '@rootnative/material3/layout'

<ScrollView>
  <Container p="lg" gap="md">{children}</Container>
</ScrollView>
<Container width="large" p="lg">{dashboard}</Container>
\`\`\``,
        ifaceName: 'ContainerProps',
      },
      {
        title: '#### Grid',
        desc: 'Equal-width column grid (extends Row). `columns` and the `span` of a `Grid.Cell` take a number or a breakpoint map. On `@rootnative/web` 0.2.1 and later, a map becomes CSS media queries, so a static export has the correct columns before hydration.',
        example: `\`\`\`tsx
import { Grid } from '@rootnative/material3/layout'

<Grid columns={3} gap="sm">{children}</Grid>
\`\`\``,
        ifaceName: 'GridProps',
      },
      {
        title: '#### Grid.Cell',
        desc: 'Grid child that spans more than one column. A plain Grid child spans exactly one. Also exported as GridCell.',
        example: `\`\`\`tsx
import { Grid } from '@rootnative/material3/layout'

<Grid columns={12} gap="md">
  <Grid.Cell span={8}>{main}</Grid.Cell>
  <Grid.Cell span={4}>{aside}</Grid.Cell>
</Grid>
\`\`\``,
        ifaceName: 'GridCellProps',
      },
    ]

    for (const entry of layoutEntries) {
      output += `${entry.title}\n\n${entry.desc}\n\n${entry.example}\n\n`
      const iface = interfaces.find((i) => i.name === entry.ifaceName)
      if (iface) {
        output += formatPropsSection(iface, typeAliases) + '\n'
      }
    }

    return output
  }

  // --- List: shared example + sub-sections ---
  if (dirName === 'list') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const listIface = interfaces.find((i) => i.name === 'ListProps')
    if (listIface) {
      output += formatSubInterface(
        listIface,
        typeAliases,
        '#### List',
        'Container for list items.',
      )
      output += '\n'
    }

    const headlineIface = interfaces.find((i) => i.name === 'ListHeadlineProps')
    if (headlineIface) {
      output += formatSubInterface(
        headlineIface,
        typeAliases,
        '#### List.Headline',
        'The `List` headline as its own component. A `FlatList` inside `List` gets no bounded height, so a long list puts `List.Headline` in the `ListHeaderComponent` of a `FlatList`, with `ListItem` rows.',
      )
      output += '\n'
    }

    const listItemIface = interfaces.find((i) => i.name === 'ListItemProps')
    if (listItemIface) {
      output += formatSubInterface(listItemIface, typeAliases, '#### ListItem')
      // `ListItemChoiceProps` is a union that makes `selected` and `checked`
      // mutually exclusive. The parser reads interfaces, so the pair is
      // described here.
      output +=
        '- `selected?: boolean` — Makes the item one choice of a ' +
        'single-choice list. `true` draws the MD3 selected item: ' +
        '`secondaryContainer` with `onSecondaryContainer` content and 16dp ' +
        'corners. With `onPress`, the item has the `radio` role and ' +
        '`aria-checked`. Set it on every item of the list. Controlled only. ' +
        'Mutually exclusive with `checked`.\n' +
        '- `checked?: boolean` — Makes the item one choice of a list with ' +
        'many choices. Same look and `aria-checked`, with the `checkbox` ' +
        'role. A `role` on the item wins, such as `switch`. Controlled only: ' +
        'flip it in `onPress`. Mutually exclusive with `selected` — the type ' +
        'rejects both together.\n'
      output += '\n'
    }

    const containerIface = interfaces.find(
      (i) => i.name === 'ListItemContainerProps',
    )
    if (containerIface) {
      output += formatSubInterface(
        containerIface,
        typeAliases,
        '#### List.ItemContainer',
        "The surface of a list row, for content that `ListItem` can't lay out, such as a `Slider` with a title. It draws the fill and the corners of a row at rest, and it has no padding and no press. Also exported as `ListItemContainer`.",
      )
      output += '\n'
    }

    output +=
      '#### ListDivider\n\n' +
      'Alias of the standalone `Divider` component — same props. See the ' +
      'Divider section above.\n'

    return output
  }

  // --- ButtonGroup: common props + the selection-mode arms ---
  if (dirName === 'button-group') {
    let output = `### ${displayName}\n\n${example}\n\n`

    // Same shape as AppBar below: `ButtonGroupProps` is a type alias over a
    // three-arm union discriminated on `selectionMode`, so the shared props come
    // from `ButtonGroupCommonProps` and the arms are described here. The arms
    // carry `selectionMode`, `value`, `defaultValue`, `onValueChange` and
    // `onItemPress`, none of which any interface the parser can see declares.
    const propsIface = interfaces.find(
      (i) => i.name === 'ButtonGroupCommonProps',
    )
    if (propsIface) {
      const section = formatPropsSection(propsIface, typeAliases)
      const inheritsLine = '- Inherits `ViewProps` (except `children`)\n'
      const armProps =
        "- `selectionMode?: 'none' | 'single' | 'multiple'` — Default: " +
        "`'none'`. Discriminates the props below. `'single'` selects one item, " +
        "`'multiple'` selects several, `'none'` is an action-only group with no " +
        'selection state.\n' +
        '- `value?: string | null | string[]` — Selected item value(s), ' +
        "controlled. `string | null` when `selectionMode` is `'single'`, " +
        "`string[]` when `'multiple'`. Rejected when `'none'`.\n" +
        '- `defaultValue?: string | null | string[]` — Initial selected ' +
        'value(s), uncontrolled. Same type per mode as `value`.\n' +
        '- `onValueChange?: (value: string | null | string[]) => void` — ' +
        'Called when the selection changes. Same type per mode as `value`. ' +
        "Rejected when `selectionMode` is `'none'`.\n" +
        '- `onItemPress?: (value: string) => void` — Called when an item is ' +
        'pressed, in every mode. The only press callback available when ' +
        "`selectionMode` is `'none'`.\n"
      output += section.includes(inheritsLine)
        ? section.replace(inheritsLine, armProps + inheritsLine)
        : section + armProps
    }

    const itemIface = interfaces.find((i) => i.name === 'ButtonGroupItem')
    if (itemIface) {
      output += '\nButtonGroupItem:\n'
      for (const member of itemIface.members) {
        const resolved = resolveTypeAlias(member.type, typeAliases)
        const opt = member.optional ? '?' : ''
        let line = `- \`${member.name}${opt}: ${resolved}\``
        if (member.comment) line += ` — ${member.comment}`
        output += line + '\n'
      }
    }

    return output
  }

  // --- AppBar: main props + AppBarAction ---
  if (dirName === 'appbar') {
    let output = `### ${displayName}\n\n${example}\n\n`

    // `AppBarProps` is a type alias — `AppBarCommonProps` intersected with a
    // union that makes `actions` and `trailing` mutually exclusive. The parser
    // reads interfaces, so the shared props come from the common interface and
    // the exclusive pair is described here, where the constraint can be stated
    // rather than implied by two independent optional props.
    const propsIface = interfaces.find((i) => i.name === 'AppBarCommonProps')
    if (propsIface) {
      const section = formatPropsSection(propsIface, typeAliases)
      const inheritsLine = '- Inherits `ViewProps` (except `children`)\n'
      const trailingProps =
        '- `actions?: AppBarAction[]` — Array of actions rendered in the ' +
        'trailing slot. Each entry is either an icon action (`{ icon }`) or a ' +
        'text action (`{ label }`, e.g. "Save"). Inside a `PortalHost`, an ' +
        'icon action shows a plain tooltip with its `accessibilityLabel`; ' +
        '`tooltip: string` replaces the text and `tooltip: false` removes it. ' +
        'Mutually exclusive with `trailing`.\n' +
        '- `trailing?: ReactNode` — Custom trailing content. Use instead of ' +
        "`actions` when the slot needs something `actions` can't build, such " +
        'as a `Menu` anchor. A standard `IconButton` in the ' +
        'slot takes the trailing icon color (see `colorScheme`); other ' +
        'content reads it with `useAppBarContentColor()`. Mutually exclusive ' +
        'with `actions` — the type rejects both together.\n'
      output += section.includes(inheritsLine)
        ? section.replace(inheritsLine, trailingProps + inheritsLine)
        : section + trailingProps
    }

    const actionIface = interfaces.find((i) => i.name === 'AppBarAction')
    if (actionIface) {
      output += '\nAppBarAction:\n'
      for (const member of actionIface.members) {
        const resolved = resolveTypeAlias(member.type, typeAliases)
        const opt = member.optional ? '?' : ''
        let line = `- \`${member.name}${opt}: ${resolved}\``
        if (member.defaultValue && member.comment) {
          line += ` — Default: \`${member.defaultValue}\`. ${member.comment}`
        } else if (member.defaultValue) {
          line += ` — Default: \`${member.defaultValue}\``
        } else if (member.comment) {
          line += ` — ${member.comment}`
        }
        output += line + '\n'
      }
    }

    return output
  }

  // --- BottomAppBar: common props + the exclusive leading pair + the two shapes ---
  if (dirName === 'bottom-app-bar') {
    let output = `### ${displayName}\n\n${example}\n\n`

    // `BottomAppBarProps` is a type alias, the same shape as `AppBarProps`:
    // the shared props come from `BottomAppBarCommonProps`, and the exclusive
    // `actions` / `leading` pair is described here.
    const propsIface = interfaces.find(
      (i) => i.name === 'BottomAppBarCommonProps',
    )
    if (propsIface) {
      const section = formatPropsSection(propsIface, typeAliases)
      const inheritsLine = '- Inherits `ViewProps` (except `children`)\n'
      const leadingProps =
        '- `actions?: BottomAppBarAction[]` — Icon actions rendered at the ' +
        'start of the bar. MD3 recommends up to four. Mutually exclusive ' +
        'with `leading`.\n' +
        '- `leading?: ReactNode` — Custom start content. Use instead of ' +
        "`actions` when the slot needs something `actions` can't build, " +
        'such as a `Menu` anchor or a `Tooltip`. A standard `IconButton` in ' +
        'the slot takes the action color; other content reads it with ' +
        '`useAppBarContentColor()`. Mutually exclusive with `actions` — the ' +
        'type rejects both together.\n'
      output += section.includes(inheritsLine)
        ? section.replace(inheritsLine, leadingProps + inheritsLine)
        : section + leadingProps
      output += '\n'
    }

    const actionIface = interfaces.find((i) => i.name === 'BottomAppBarAction')
    if (actionIface) {
      output += formatSubInterface(
        actionIface,
        typeAliases,
        '#### BottomAppBarAction',
        'One icon action at the start of the bar.',
      )
    }

    const fabIface = interfaces.find((i) => i.name === 'BottomAppBarFab')
    if (fabIface) {
      output += formatSubInterface(
        fabIface,
        typeAliases,
        '#### BottomAppBarFab',
        'The FAB at the end of the bar. It renders a flat `FAB`: no shadow and no lift on hover.',
      )
    }

    return output
  }

  // --- Toolbar: common props + the props of each variant ---
  if (dirName === 'toolbar') {
    let output = `### ${displayName}\n\n${example}\n\n`

    // `ToolbarProps` is a type alias: the shared props come from
    // `ToolbarCommonProps`, and the union on `variant` is described here.
    const propsIface = interfaces.find((i) => i.name === 'ToolbarCommonProps')
    if (propsIface) {
      const section = formatPropsSection(propsIface, typeAliases)
      const inheritsLine = '- Inherits `ViewProps`\n'
      const variantProps =
        "- `variant?: 'floating' | 'docked'` — Default: `'floating'`. The MD3 " +
        'toolbar type. `floating` is a 64dp pill at elevation level 3 that ' +
        'sizes to its content. `docked` is a full-width 64dp bar with no ' +
        'corner and no shadow, which MD3 recommends in place of the bottom ' +
        'app bar.\n' +
        "- `orientation?: 'horizontal' | 'vertical'` — Default: " +
        "`'horizontal'`. Floating only. `vertical` lays the items out in a " +
        'column, in a pill 64dp wide.\n' +
        "- `hideEdge?: 'bottom' | 'top' | 'start' | 'end'` — Default: " +
        "`'bottom'`, or `'end'` when vertical. Floating only. The screen " +
        'edge the toolbar leaves by on scroll, with `scrollOffset`. It moves ' +
        'by its own size, the MD3 distance to the edge (16dp, or 24dp when ' +
        'vertical) and the safe-area inset of that edge.\n' +
        '- `leading?: ReactNode` — Floating only. Content before the middle ' +
        'content (start, or top when vertical), shown only while ' +
        '`expanded`.\n' +
        '- `trailing?: ReactNode` — Floating only. Content after the middle ' +
        'content (end, or bottom when vertical), shown only while ' +
        '`expanded`.\n' +
        '- `expanded?: boolean` — Default: `true`. Floating only. Without a ' +
        'FAB, whether `leading` and `trailing` show; a change opens or closes ' +
        'them with the fast spatial spring, as a clip from their outer edge. ' +
        'With a FAB, whether the toolbar shows at all: collapsed, only the ' +
        'FAB stays, at 80dp. A closed part leaves the screen-reader tree and ' +
        'the tab order. While a screen reader is on (iOS and Android), the ' +
        'toolbar stays expanded.\n' +
        '- `fab?: ToolbarFab` — Floating only. A FAB beside the toolbar, 8dp ' +
        'away: 56dp while expanded, 80dp while collapsed, in ' +
        '`secondaryContainer` (or `tertiaryContainer` when vibrant). The ' +
        'type rejects it together with `leading` or `trailing`.\n' +
        "- `fabPosition?: 'start' | 'end'` — Default: `'end'`. Floating only. " +
        'Where the FAB sits: `start` is before the toolbar (start, or top ' +
        'when vertical), `end` after it.\n' +
        "- `arrangement?: 'space-between' | 'fixed'` — Default: " +
        "`'space-between'`. Docked only. `space-between` puts the first item " +
        'at the start and the last at the end, at least 4dp apart. `fixed` ' +
        'centres the items 32dp apart.\n' +
        '- `insetBottom?: boolean` — Default: `false`. Docked only. Adds the ' +
        'bottom safe-area inset below the 64dp row.\n' +
        '- `insetSides?: boolean` — Default: `true`. Docked only. Pads the ' +
        'row by the side safe-area insets, and inside a `Layout` that pads ' +
        'the sides pulls the background back through that padding.\n' +
        '- The docked-only props are a type error on a floating toolbar, ' +
        'and the floating-only props are a type error on a docked one.\n'
      output += section.includes(inheritsLine)
        ? section.replace(inheritsLine, variantProps + inheritsLine)
        : section + variantProps
      output += '\n'
    }

    const fabIface = interfaces.find((i) => i.name === 'ToolbarFab')
    if (fabIface) {
      output += formatSubInterface(
        fabIface,
        typeAliases,
        '#### ToolbarFab',
        'The FAB beside a floating toolbar. The toolbar sizes and colors it.',
      )
    }

    return output
  }

  // --- SearchBar: common props + the exclusive trailing pair + SearchBarAction ---
  if (dirName === 'search-bar') {
    let output = `### ${displayName}\n\n${example}\n\n`

    // `SearchBarProps` is a type alias, the same shape as `AppBarProps`: the
    // shared props come from `SearchBarCommonProps`, and the exclusive
    // `actions` / `trailing` pair is described here.
    const propsIface = interfaces.find((i) => i.name === 'SearchBarCommonProps')
    if (propsIface) {
      output += formatPropsSection(propsIface, typeAliases)
      output +=
        '- `actions?: SearchBarAction[]` — Icon buttons rendered in the ' +
        'trailing slot, such as a voice action. Mutually exclusive with ' +
        '`trailing`.\n' +
        '- `trailing?: ReactNode` — Custom trailing content, such as an ' +
        '`Avatar`. Mutually exclusive with `actions` — the type rejects both ' +
        "together. The clear button isn't part of the slot: it shows before " +
        'either one while the bar holds text.\n' +
        '- Inherits `TextInputProps` (except `editable`, `style`)\n'
    }

    const actionIface = interfaces.find((i) => i.name === 'SearchBarAction')
    if (actionIface) {
      output += '\nSearchBarAction:\n'
      for (const member of actionIface.members) {
        const resolved = resolveTypeAlias(member.type, typeAliases)
        const opt = member.optional ? '?' : ''
        let line = `- \`${member.name}${opt}: ${resolved}\``
        if (member.defaultValue && member.comment) {
          line += ` — Default: \`${member.defaultValue}\`. ${member.comment}`
        } else if (member.defaultValue) {
          line += ` — Default: \`${member.defaultValue}\``
        } else if (member.comment) {
          line += ` — ${member.comment}`
        }
        output += line + '\n'
      }
    }

    output +=
      '\nThis is the MD3 search **bar**. `SearchView` is the MD3 search ' +
      '**view**, the panel that opens from the bar.\n'

    return output
  }

  // --- Chip: discriminated union, one sub-section per variant ---
  if (dirName === 'chip') {
    let output = `### ${displayName}\n\n${example}\n\n`
    output +=
      '`ChipProps` is a discriminated union on `variant`. Each variant exposes only its valid props — `selected` is filter-only, `elevated` is unavailable on `input`, and on `input` `avatar` and `leadingIcon` are mutually exclusive at the type level.\n\n'

    output += 'Common props (every variant):\n'
    output += '- `children: string` — Text label rendered inside the chip.\n'
    output +=
      '- `onPress?: (event: GestureResponderEvent) => void` — Called when the chip is pressed. With no `onPress`, `onLongPress` or `href`, an assist, suggestion or input chip is a static label: no button role and no tab stop. A filter chip is always a button, because a press toggles it. Expo Router\'s `<Link asChild>` passes `role="link"` and `href`, so the chip renders as an `<a>` on the web.\n'
    output +=
      '- `iconSize?: number` — Default: `18`. Size of the leading icon in dp.\n'
    output +=
      '- `containerColor?: string` — Override the container (background) color. State-layer colors auto-derived.\n'
    output +=
      '- `contentColor?: string` — Override the content (label and icon) color. State-layer colors auto-derived when no `containerColor` is set.\n'
    output +=
      '- `labelStyle?: StyleProp<TextStyle>` — Additional style applied to the label text.\n'
    output +=
      '- `closeAccessibilityLabel?: string` — Default: `` `Remove ${children}` ``. Accessible name for the trailing close affordance, which is a separate a11y target from the chip itself.\n'
    output +=
      '- `style?: StyleProp<ViewStyle>` — Style for the chip. The keys that place or size it in its parent — `alignSelf`, `flex`, `flexGrow`, `flexShrink`, `flexBasis`, `width`, the margins, `position`, the insets and `zIndex` — go to the outer wrapper, so the focus ring and the shadow move with it. `minWidth` and `maxWidth` go with a `width`; alone, they style the container. The wrapper sets no `alignSelf`, so the `alignItems` of the parent places the chip. In a parent that stretches its children, the chip keeps its own width at the start edge. Every other key styles the container. Static form only.\n'
    output += '- Inherits `PressableProps` (except `children`)\n\n'

    const interfaceVariants: {
      iface: string
      heading: string
      description: string
    }[] = [
      {
        iface: 'AssistChipProps',
        heading: '#### Assist (default)',
        description:
          'Smart, contextual actions related to the surrounding content.',
      },
      {
        iface: 'FilterChipProps',
        heading: '#### Filter',
        description:
          'Toggleable chip used to refine or narrow content. Supports a `selected` state and an optional close icon while selected.',
      },
      {
        iface: 'SuggestionChipProps',
        heading: '#### Suggestion',
        description: 'Dynamic recommendations or follow-up actions.',
      },
    ]

    for (const v of interfaceVariants) {
      const iface = interfaces.find((i) => i.name === v.iface)
      if (iface) {
        output += formatSubInterface(
          iface,
          typeAliases,
          v.heading,
          v.description,
        )
        output += '\n'
      }
    }

    output += '#### Input\n\n'
    output +=
      'User-entered information such as a tag or contact. Always outlined; supports either `avatar` or `leadingIcon` (mutually exclusive) plus an optional close icon.\n\n'
    output += 'Variant-specific props:\n'
    output += "- `variant: 'input'`\n"
    output +=
      '- `avatar?: ReactNode` — Custom avatar content (e.g. a small Image or View) before the label. Mutually exclusive with `leadingIcon`.\n'
    output +=
      '- `leadingIcon?: IconSource` — Icon rendered before the label. Mutually exclusive with `avatar`.\n'
    output +=
      '- `onClose?: () => void` — Callback fired when the close/remove icon is pressed. When provided, renders a trailing close icon.\n'

    return output
  }

  // --- Progress: shared example + LinearProgress + CircularProgress ---
  if (dirName === 'progress') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const linearIface = interfaces.find((i) => i.name === 'LinearProgressProps')
    if (linearIface) {
      output += formatSubInterface(
        linearIface,
        typeAliases,
        '#### LinearProgress',
        'Horizontal progress indicator. Omit `progress` for indeterminate mode.',
      )
      output += '\n'
    }

    const circularIface = interfaces.find(
      (i) => i.name === 'CircularProgressProps',
    )
    if (circularIface) {
      output += formatSubInterface(
        circularIface,
        typeAliases,
        '#### CircularProgress',
        'Circular progress indicator. Omit `progress` for indeterminate mode.',
      )
    }

    return output
  }

  // --- Snackbar: provider props + show() options ---
  if (dirName === 'snackbar') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const providerIface = interfaces.find(
      (i) => i.name === 'SnackbarProviderProps',
    )
    if (providerIface) {
      output += formatSubInterface(
        providerIface,
        typeAliases,
        '#### SnackbarProvider',
        'Owns the queue. Mount once, inside `ThemeProvider` and inside `PortalHost`.',
      )
      output += '\n'
    }

    const optionsIface = interfaces.find((i) => i.name === 'SnackbarOptions')
    if (optionsIface) {
      output += formatSubInterface(
        optionsIface,
        typeAliases,
        '#### useSnackbar().show(options)',
        'Enqueues a snackbar and returns its id. `hide(id?)` dismisses one (visible or queued); `clear()` drops everything.',
      )
    }

    return output
  }

  // --- Tabs: row props + the shape of one item ---
  if (dirName === 'tabs') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const propsIface = interfaces.find((i) => i.name === 'TabsProps')
    if (propsIface) {
      output += formatPropsSection(propsIface, typeAliases)
      output += '\n'
    }

    const itemIface = interfaces.find((i) => i.name === 'TabItem')
    if (itemIface) {
      output += formatSubInterface(
        itemIface,
        typeAliases,
        '#### TabItem',
        'One tab. `value` is what `onValueChange` reports and what `value` / `defaultValue` match against.',
      )
    }

    return output
  }

  // --- NavigationBar: bar props + the shape of one destination ---
  if (dirName === 'navigation-bar') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const propsIface = interfaces.find((i) => i.name === 'NavigationBarProps')
    if (propsIface) {
      output += formatPropsSection(propsIface, typeAliases)
      output += '\n'
    }

    const itemIface = interfaces.find((i) => i.name === 'NavigationBarItem')
    if (itemIface) {
      output += formatSubInterface(
        itemIface,
        typeAliases,
        '#### NavigationBarItem',
        'One destination. `value` is what `onValueChange` reports and what `value` / `defaultValue` match against.',
      )
    }

    return output
  }

  // --- NavigationRail: rail props; items share NavigationBarItem ---
  if (dirName === 'navigation-rail') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const propsIface = interfaces.find((i) => i.name === 'NavigationRailProps')
    if (propsIface) {
      output += formatPropsSection(propsIface, typeAliases)
      output += '\n'
    }

    output +=
      '#### NavigationRailItem\n\n' +
      'The same shape as `NavigationBarItem` (see NavigationBar above): ' +
      '`value`, `label`, `icon`, `selectedIcon?`, `badge?`, `disabled?`, ' +
      '`accessibilityLabel?`. One array can feed a `NavigationBar` on a ' +
      'compact window and a `NavigationRail` on a wider one.\n'

    return output
  }

  // --- NavigationDrawer: common props + the modal/standard arms + sub-components ---
  if (dirName === 'navigation-drawer') {
    let output = `### ${displayName}\n\n${example}\n\n`

    // `NavigationDrawerProps` is a type alias — `NavigationDrawerCommonProps`
    // intersected with a union that gives the modal variant `visible` /
    // `onDismiss` and rejects them on the standard one. The parser reads
    // interfaces, so the shared props come from the common interface and the
    // arms are described here.
    const propsIface = interfaces.find(
      (i) => i.name === 'NavigationDrawerCommonProps',
    )
    if (propsIface) {
      const section = formatPropsSection(propsIface, typeAliases)
      const inheritsLine =
        '- Inherits `ViewProps` (except `children`, `style`)\n'
      const armProps =
        "- `variant?: 'modal' | 'standard'` — Default: `'modal'`. `'modal'` " +
        'slides in over the content from the start edge, behind a scrim, and ' +
        "renders through `Portal`. `'standard'` renders in place as a " +
        'permanent side panel.\n' +
        '- `visible: boolean` — **Modal only, required.** Whether the drawer ' +
        'is shown. Exit animations run before it unmounts.\n' +
        '- `onDismiss: () => void` — **Modal only, required.** Called on a ' +
        'scrim press, Android back, Escape on the web, or a destination press ' +
        'when `dismissOnSelect` is on. Set `visible` to `false` in response.\n' +
        '- `dismissable?: boolean` — Modal only. Default: `true`. Whether the ' +
        'scrim press, Android back, and Escape dismiss the drawer.\n' +
        '- `dismissOnSelect?: boolean` — Modal only. Default: `true`. Whether ' +
        'a destination press also calls `onDismiss`.\n' +
        '- `hostName?: string` — Modal only. Render into a named `PortalHost`.\n' +
        '- `scrimStyle?: StyleProp<ViewStyle>` — Modal only. Style for the scrim.\n' +
        "- `scrimAccessibilityLabel?: string` — Modal only. Default: `'Close " +
        "navigation drawer'`.\n" +
        'The type rejects every modal prop on `variant="standard"`.\n'
      output += section.includes(inheritsLine)
        ? section.replace(inheritsLine, armProps + inheritsLine)
        : section + armProps
      output += '\n'
    }

    const itemIface = interfaces.find(
      (i) => i.name === 'NavigationDrawerItemProps',
    )
    if (itemIface) {
      output += formatSubInterface(
        itemIface,
        typeAliases,
        '#### NavigationDrawer.Item',
        'One destination: a 56dp row with an optional 24dp icon, a `labelLarge` label, and an optional trailing badge text. Active when `value` matches the drawer selection.',
      )
      output += '\n'
    }

    const sectionIface = interfaces.find(
      (i) => i.name === 'NavigationDrawerSectionProps',
    )
    if (sectionIface) {
      output += formatSubInterface(
        sectionIface,
        typeAliases,
        '#### NavigationDrawer.Section',
        'A group of destinations with an optional `titleSmall` headline, 56dp tall and inset 28dp from the sheet edge.',
      )
      output += '\n'
    }

    output +=
      '#### NavigationDrawer.Divider\n\n' +
      'A `Divider` inset 28dp from both sheet edges, for use between sections. ' +
      'Takes `DividerProps` except `orientation`, `insetStart` and `insetEnd`, ' +
      'which are fixed.\n'

    return output
  }

  // --- SideSheet: common props + the modal/standard arms ---
  if (dirName === 'side-sheet') {
    let output = `### ${displayName}\n\n${example}\n\n`

    // `SideSheetProps` is a type alias, the same shape as
    // `NavigationDrawerProps`: the shared props come from
    // `SideSheetCommonProps`, and the arms are described here because the
    // parser reads interfaces only.
    const propsIface = interfaces.find((i) => i.name === 'SideSheetCommonProps')
    if (propsIface) {
      const section = formatPropsSection(propsIface, typeAliases)
      const inheritsLine =
        '- Inherits `ViewProps` (except `children`, `style`)\n'
      const armProps =
        "- `variant?: 'modal' | 'standard'` — Default: `'modal'`. `'modal'` " +
        'slides in over the content behind a scrim and renders through ' +
        "`Portal`. `'standard'` renders in place, beside the main content, " +
        'which stays interactive.\n' +
        '- `visible: boolean` — **Modal only, required.** Whether the sheet ' +
        'is shown. Exit animations run before it unmounts.\n' +
        '- `onDismiss: () => void` — **Required on a modal sheet, optional ' +
        'on a standard one.** Called by the close button, which shows only ' +
        'when `onDismiss` is set. On a modal sheet a scrim press, Android ' +
        'back and Escape on the web also call it.\n' +
        '- `dismissable?: boolean` — Modal only. Default: `true`. Whether the ' +
        'scrim press, Android back, and Escape dismiss the sheet. The close ' +
        'button always calls `onDismiss`.\n' +
        "- `edge?: 'start' | 'end'` — Modal only. Default: `'end'`. Screen " +
        "edge the sheet enters from; `'end'` is the right edge in LTR.\n" +
        '- `hostName?: string` — Modal only. Render into a named `PortalHost`.\n' +
        '- `scrimStyle?: StyleProp<ViewStyle>` — Modal only. Style for the scrim.\n' +
        "- `scrimAccessibilityLabel?: string` — Modal only. Default: `'Close " +
        "side sheet'`.\n" +
        'The type rejects every modal-only prop on `variant="standard"`.\n'
      output += section.includes(inheritsLine)
        ? section.replace(inheritsLine, armProps + inheritsLine)
        : section + armProps
    }

    return output
  }

  // --- Menu: surface props + Menu.Item ---
  if (dirName === 'fab-menu') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const propsIface = interfaces.find((i) => i.name === 'FABMenuProps')
    if (propsIface) {
      output += formatPropsSection(propsIface, typeAliases)
      output += '\n'
    }

    const itemIface = interfaces.find((i) => i.name === 'FABMenuItemProps')
    if (itemIface) {
      output += formatSubInterface(
        itemIface,
        typeAliases,
        '#### FABMenu.Item',
        'One action: a 56dp pill with an icon and a `titleMedium` label. ' +
          'Pressing it runs `onPress`, then closes the menu. The items show ' +
          'one by one from the FAB up, and hide from the top down.',
      )
    }

    return output
  }

  if (dirName === 'menu') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const propsIface = interfaces.find((i) => i.name === 'MenuProps')
    if (propsIface) {
      output += formatPropsSection(propsIface, typeAliases)
      output += '\n'
    }

    // `MenuItemProps` is a type alias: `MenuItemCommonProps` intersected with
    // a union that makes `selected` and `checked` mutually exclusive. The
    // parser reads interfaces, so the exclusive pair is described here.
    const itemIface = interfaces.find((i) => i.name === 'MenuItemCommonProps')
    if (itemIface) {
      output += formatSubInterface(
        itemIface,
        typeAliases,
        '#### Menu.Item',
        'One choice. Pressing it closes the menu unless `closeOnPress` is `false`.',
      )
      output +=
        '- `selected?: boolean` — Makes the item one choice of a ' +
        'single-choice group, such as a sort order. `true` draws the MD3 ' +
        'selected item: `secondaryContainer` with `onSecondaryContainer` ' +
        'content, or in a vertical menu `tertiaryContainer` with ' +
        '`onTertiaryContainer` content and 12dp corners (`tertiary` with ' +
        '`onTertiary` content when vibrant). A screen reader ' +
        'hears `aria-checked`; the web renders ' +
        '`role="menuitemradio"`. Set it on every item of the group. ' +
        'Controlled only. Mutually exclusive with `checked`.\n' +
        '- `checked?: boolean` — Makes the item an on/off setting, such as ' +
        '"Show hidden files". Same colors and `aria-checked`; the web ' +
        'renders `role="menuitemcheckbox"`. Controlled only: flip it in ' +
        '`onPress`. Mutually exclusive with `selected` — the type rejects ' +
        'both together.\n'
    }

    const groupIface = interfaces.find((i) => i.name === 'MenuGroupProps')
    if (groupIface) {
      output += '\n'
      output += formatSubInterface(
        groupIface,
        typeAliases,
        '#### Menu.Group',
        'A group of items with an optional label, in a vertical menu only. ' +
          'Two or more groups each draw their own surface with their position ' +
          'shape. One group stays on the menu surface. In a baseline menu it ' +
          'renders its children with no label, and warns in dev.',
      )
    }

    return output
  }

  // --- Card: main props + the three region slots ---
  if (dirName === 'card') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const propsIface = interfaces.find((i) => i.name === 'CardProps')
    if (propsIface) {
      output += formatPropsSection(propsIface, typeAliases)
      output += '\n'
    }

    const slots: [string, string, string][] = [
      [
        'CardMediaProps',
        '#### Card.Media',
        'Edge-to-edge media. No padding of its own, and the card clips it to the corner radius. Size it with `height` or `aspectRatio`; children then stretch to fill.',
      ],
      [
        'CardContentProps',
        '#### Card.Content',
        'Padded text block — 16dp on every side, with a small gap between children.',
      ],
      [
        'CardActionsProps',
        '#### Card.Actions',
        'Row of action buttons, 8dp gap, aligned to the trailing edge by default.',
      ],
    ]

    for (const [ifaceName, heading, description] of slots) {
      const iface = interfaces.find((i) => i.name === ifaceName)
      if (!iface) continue
      output += formatSubInterface(iface, typeAliases, heading, description)
      output += '\n'
    }

    return output
  }

  // --- Dialog: main props + the four compound slots ---
  if (dirName === 'dialog') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const propsIface = interfaces.find((i) => i.name === 'DialogProps')
    if (propsIface) {
      output += formatPropsSection(propsIface, typeAliases)
      output += '\n'
    }

    const slots: [string, string, string][] = [
      [
        'DialogIconProps',
        '#### Dialog.Icon',
        'Optional 24dp hero icon in `secondary`. Its presence centers the headline.',
      ],
      [
        'DialogTitleProps',
        '#### Dialog.Title',
        'Headline — `headlineSmall` in the basic variant, `titleLarge` in the fullscreen header.',
      ],
      [
        'DialogContentProps',
        '#### Dialog.Content',
        'Supporting text (strings get `bodyMedium` / `onSurfaceVariant`) or arbitrary content.',
      ],
      [
        'DialogActionsProps',
        '#### Dialog.Actions',
        'End-aligned row of text buttons, 8dp gap. Moves into the header in the fullscreen variant.',
      ],
    ]

    for (const [ifaceName, heading, description] of slots) {
      const iface = interfaces.find((i) => i.name === ifaceName)
      if (!iface) continue
      output += formatSubInterface(iface, typeAliases, heading, description)
      output += '\n'
    }

    return output
  }

  // --- Portal: Portal + PortalHost + the z-order contract ---
  if (dirName === 'portal') {
    let output = `### ${displayName}\n\n${example}\n\n`

    const portalIface = interfaces.find((i) => i.name === 'PortalProps')
    if (portalIface) {
      output += formatSubInterface(
        portalIface,
        typeAliases,
        '#### Portal',
        'Teleports its children into a host overlay layer. Renders nothing inline. With no `<PortalHost>` ancestor it falls back to rendering its children inline and logs a `console.error` in dev — check the console first if a `BottomSheet`, `Dialog`, `Snackbar`, `Menu` or `Tooltip` renders nothing at all.',
      )
      output += '\n'
    }

    const hostIface = interfaces.find((i) => i.name === 'PortalHostProps')
    if (hostIface) {
      output += formatSubInterface(
        hostIface,
        typeAliases,
        '#### PortalHost',
        'Mount once at the app root. A `name` makes it a scoped slot that `<Portal hostName>` can target.',
      )
      output += '\n'
    }

    output +=
      '#### React context\n\n' +
      "`Portal` carries only the theme, the mode, the icon resolver and the named transitions of its call site. The content renders at the host, so it can't read any other provider that sits between the host and the `Portal`, such as a form provider or the navigation context of a screen. This also applies to `Dialog`, `Menu`, `BottomSheet` and each other overlay that renders through `Portal`. A provider above the `PortalHost` works. For a provider below it, call the hook in the component that renders the overlay and pass the value in, or provide the value again inside the overlay. In a `Dialog`, put the provider inside `Dialog.Content` or `Dialog.Actions`, not around the slots: `Dialog` treats a wrapped slot as body content.\n\n"

    output +=
      '#### PORTAL_LAYERS\n\n' +
      'Z-order contract for overlays in the same host — portals stack by ascending `priority`, ties broken by mount order. Default `priority` is `0`.\n\n' +
      '- `sheet: 100` — bottom/side sheets and their scrim\n' +
      '- `dialog: 200` — dialogs and their scrim\n' +
      '- `snackbar: 300` — snackbars, above an open dialog\n' +
      '- `menu: 400` — menus and dropdowns\n' +
      '- `tooltip: 500` — tooltips, topmost\n\n' +
      'The 100-point gaps let you slot custom overlays between layers (`PORTAL_LAYERS.dialog + 1`). `priority` orders portals within one host only — stacking between hosts follows tree position.\n'

    return output
  }

  // --- Standard single-component section ---
  let output = `### ${displayName}\n\n${example}\n\n`

  const propsIface = interfaces.find((i) => i.name.endsWith('Props'))
  if (propsIface) {
    output += formatPropsSection(propsIface, typeAliases)
  }

  return output
}

// ============================================================
// Content: Components (auto-extracted props + static examples)
// ============================================================

function componentsContent(): string {
  let output = ''

  output += `Import via subpath (preferred): \`import { X } from '@rootnative/material3/x'\`
Import via root: \`import { X } from '@rootnative/material3'\`

### When to pick which

**Overlays** — all five render through \`Portal\` and need the root \`PortalHost\` (see App root setup):

| You want | Component |
| --- | --- |
| A blocking decision or confirmation | \`Dialog\` |
| A task panel or options sheet from the bottom edge | \`BottomSheet\` |
| A list of contextual actions anchored to a control | \`Menu\` |
| A short label on hover / long-press | \`Tooltip\` |
| A transient, passive message with an optional action | \`Snackbar\` (via \`useSnackbar()\`) |

**Loading and progress:**

| You want | Component |
| --- | --- |
| Determinate or indeterminate progress on a bar | \`LinearProgress\` |
| The same, in a circle | \`CircularProgress\` |
| An indeterminate MD3 Expressive wait indicator | \`LoadingIndicator\` |
| A placeholder shaped like the content it stands in for (image, text row) | \`Skeleton\` |

### Component override pattern

All interactive components follow a 3-tier override system. Merge order: theme defaults → variant → semantic props → style props (last wins).

Standard override props on interactive components:
- \`containerColor?: string\` — Root container background. Hover/press state-layer colors auto-derived.
- \`contentColor?: string\` — Content (label + icons) color. State-layer colors auto-derived.
- \`labelStyle?: StyleProp<TextStyle>\` — Text-specific overrides (doesn't affect icons).
- \`style\` — Root container style.

Disabled state always uses standard MD3 disabled treatment (38% onSurface) regardless of overrides.

---

`

  output += COMPONENT_ORDER.map((name) => generateComponentSection(name)).join(
    '\n---\n\n',
  )

  return output
}

// ============================================================
// Content: Web without Expo (static template)
// ============================================================

/**
 * The config a bundler without Metro needs. Each item was a real failure in
 * an Electron app built with Vite: the build passed and nothing animated,
 * `global` was not defined, and the icon import did not resolve. The icon
 * import now sits behind the `mdi` subpath, so step 5 is a choice, not an alias.
 */
function webWithoutExpoContent(): string {
  return `Expo and Metro do five things for a web app that Vite, webpack, an
Electron renderer or a Tauri renderer don't. Each one is a build or runtime
failure without it. The docs page "Web without Expo" has a full Vite config
and a full webpack config.

1. **Alias \`react-native\` to \`react-native-web\`**, with an exact match
   (\`/^react-native$/\`), so \`react-native-svg\` and the other
   \`react-native-*\` packages keep their names.
2. **Resolve \`.web.tsx\`, \`.web.ts\`, \`.web.mjs\` and \`.web.js\` before the
   plain extensions.** The safe-area package, Reanimated and this library ship
   web variants that Metro picks by platform.
3. **Run \`react-native-worklets/plugin\` on the app source and on
   \`node_modules/@rootnative\`, \`node_modules/react-native-reanimated\` and
   \`node_modules/react-native-worklets\`.** All three ship raw \`'worklet'\`
   directives. A bundler skips \`node_modules\` by default; the build then
   succeeds and nothing animates, with no error in production. Inertia logs one
   \`console.error\` at the first \`Motion\` render when the plugin is missing.
   An include that covers \`@rootnative\` only logs \`timing easing: the
   provided easing function is not a worklet\` in a dev build.
4. **Define \`global\` as \`globalThis\`, plus \`__DEV__\` and
   \`process.env.NODE_ENV\`.** Reanimated reads \`global\`; a browser and a
   sandboxed Electron renderer throw \`ReferenceError: global is not defined\`
   without the define.
5. **Choose an icon set.** A string icon name needs an \`iconResolver\` on
   \`ThemeProvider\`. For MaterialDesignIcons, install
   \`@react-native-vector-icons/material-design-icons\` and \`expo-font\`, which run on
   web without the rest of Expo, and pass \`mdiResolver\` from
   \`@rootnative/material3/mdi\`. For your own icons, register your resolver
   and skip the install: only the \`mdi\` subpath imports the icon package,
   so no alias is needed.

Vite, with \`@rolldown/plugin-babel\`:

\`\`\`ts
babel({
  include: [
    /src\\/.*\\.tsx?$/,
    /node_modules\\/(@rootnative|react-native-reanimated|react-native-worklets)\\/.*\\.m?js$/,
  ],
  exclude: /\\0rolldown\\/runtime\\.js/,
  plugins: ['react-native-worklets/plugin'],
})
\`\`\`

\`vite dev\` needs steps 2 and 3 a second time. Its dependency pre-bundle is a
separate Rolldown pass that reads neither \`plugins\` nor
\`resolve.extensions\`, so give it its own copy in
\`optimizeDeps.rolldownOptions\`: \`plugins\` with the same \`babel()\` call
(the \`node_modules\` pattern is enough there) and \`resolve: { extensions }\`.
Without the extensions, \`vite dev\` stops at start with \`Flow is not
supported\` in \`react-native/Libraries/...\`. Without the plugin, the page is
blank and Reanimated throws \`useAnimatedStyle was used without a dependency
array or Babel plugin\`. \`vite build\` has no pre-bundle and ignores the
block. A webpack dev server uses the build rules and needs no second copy.

The app root is the same as on Expo, and no \`SafeAreaProvider\` is needed.
Electron adds three facts: set the bundler base path to \`./\` for a
\`file://\` page, allow \`'unsafe-inline'\` in \`style-src\` because
\`react-native-web\` inserts its style sheet at run time, and the \`global\`
define is required in a sandboxed renderer. Electron isn't yet listed as a
tested host.`
}

// ============================================================
// Content: App root setup (static template)
// ============================================================

/**
 * The assembled provider stack, in one snippet.
 *
 * Every constraint below is stated correctly in its own section — `PortalHost`
 * under Portal, `SnackbarProvider` under Snackbar, `ThemeProvider` in
 * `core/llms.txt` — and nowhere together. A reader who needs a working app root
 * had to find four sections in two files and hold the nesting rules in their
 * head. This section is the assembled result, so it stays first.
 */
function appRootContent(): string {
  return `Mount the providers once, at the app root, in this order. Each provider
below is also documented on its own; this is the assembled result.

\`\`\`tsx
import { mdiResolver } from '@rootnative/material3/mdi'
import { PortalHost } from '@rootnative/material3/portal'
import { SnackbarProvider } from '@rootnative/material3/snackbar'
import { ThemeProvider } from '@rootnative/core'
import { darkTheme, lightTheme } from '@rootnative/material3/theme'

export default function App() {
  return (
    <ThemeProvider
      theme={{ light: lightTheme, dark: darkTheme }}
      iconResolver={mdiResolver}
    >
      <PortalHost>
        <SnackbarProvider>
          {/* Your app */}
        </SnackbarProvider>
      </PortalHost>
    </ThemeProvider>
  )
}
\`\`\`

That is the whole stack — three providers, and **no \`SafeAreaProvider\` of your
own**. \`react-native-safe-area-context\` is a required peer dep. On iOS and
Android, \`PortalHost\` adds a \`SafeAreaProvider\` when the app has none (Expo
Router adds one already). So the components that apply insets (\`Layout\`,
\`AppBar\`, \`NavigationBar\`, \`BottomSheet\`, \`Snackbar\`) read the insets from its
context, and in RTL each side inset lands on its own side. A component outside
\`PortalHost\` and outside any provider falls back to the package's native
\`SafeAreaView\`, and in RTL that puts the side insets on the wrong side, so it
warns once in development. On the web, \`PortalHost\` adds no provider: without
one the components apply zero insets, because a browser has no insets to
measure there. Add a \`SafeAreaProvider\` on
web when the page needs the \`env(safe-area-inset-*)\` values of a notched
device, or when your own code calls \`useSafeAreaInsets\`.

Why that order:

- **\`ThemeProvider\`** — above every component, since all of them read the theme.
  Passing the \`{ light, dark }\` pair (rather than one theme) is what enables
  \`useThemeMode()\` in descendants; it then follows the OS setting on its own. Add
  \`storage={AsyncStorage}\` to remember an explicit choice across launches. On
  web, pass \`localStorage\` itself: a \`getItem\` or \`setItem\` that throws is
  caught and the mode stays at \`defaultMode\`, so no wrapper is needed.
  \`iconResolver\` renders string icon names; \`mdiResolver\` is the
  MaterialDesignIcons one and the only module that imports
  \`@react-native-vector-icons/material-design-icons\`. Pass your own resolver
  instead to drop that peer.
- **\`PortalHost\`** — inside \`ThemeProvider\`, so portalled overlays are themed
  too, and above your screens, so overlays get the whole window. One host at the
  root; \`Dialog\`, \`BottomSheet\`, \`Menu\`, \`Tooltip\` and \`Snackbar\` all need it.
  Nesting an unnamed host inside another **shadows** the outer one — use
  \`name\` for a scoped host.
- **\`SnackbarProvider\`** — inside both, because it renders through a \`Portal\` and
  its snackbars are themed. It owns the queue; \`useSnackbar()\` works anywhere
  below it. No \`bottomOffset\` is needed here unless every screen carries the same
  bottom furniture: the provider already applies the bottom safe-area inset **and**
  the snackbar's own 16dp margin, so the offset covers only what sits on top of
  those. A screen with a FAB should call \`useSnackbarOffset(snackbarOffsetFor(
  FAB_SIZES.baseline))\` instead, which applies while that screen is mounted and
  reverts on unmount. Where you render a \`NavigationBar\` or a \`BottomAppBar\`,
  call \`useSnackbarOffset(NAVIGATION_BAR_HEIGHT)\` or
  \`useSnackbarOffset(BOTTOM_APP_BAR_HEIGHT)\`, or the snackbar covers the bar.
  Compute the number rather than hard-coding one — a literal
  \`88\` double-counts the 16dp margin the layer already added.

**No gesture-handler setup is required.** \`react-native-gesture-handler\` isn't a
peer dependency of any \`@rootnative/*\` package, so there is no
\`GestureHandlerRootView\` in the stack above. \`BottomSheet\` drag runs on
\`@rootnative/inertia/touch\`, which is built on React Native's own \`PanResponder\`
for exactly this reason; every other interaction uses \`Pressable\`.

Nothing else belongs at the root. Every other component works wherever you
render it.`
}

// ============================================================
// Content: Jest setup (static template)
// ============================================================

/**
 * How to make a consumer's Jest suite load these packages.
 *
 * This is the one setup step no `llms.txt` stated, and it is not guessable:
 * the failure is a syntax error inside `node_modules` on a package the reader
 * did not write, and the obvious fix (`transformIgnorePatterns`) does nothing
 * on its own. Verified here against the installed presets —
 * `react-native/jest-preset` transforms `^.+\.(js|ts|tsx)$`, so the 11 `.mjs`
 * files in `@rootnative/inertia/dist` match no transform at all.
 */
function jestSetupContent(): string {
  return `Every \`@rootnative/*\` package ships ESM. A consumer's Jest suite needs
two things to load them, and the second one is the step people miss.

\`\`\`js
// jest.config.js
module.exports = {
  preset: require.resolve('@rootnative/inertia/jest-preset'),
  transform: {
    // The parent preset matches only .js, .ts and .tsx, so .mjs needs its own entry.
    '^.+\\\\.mjs$': 'babel-jest',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@rootnative|@material/material-color-utilities)/)',
  ],
}
\`\`\`

**\`transformIgnorePatterns\` alone isn't enough, and that is the trap.** The two
settings do different jobs, and only one of them is widely known:

- \`transformIgnorePatterns\` says a file is *allowed* to be transformed.
- \`transform\` says a file *matches a transformer*.

A file that matches no transformer is never transformed — allowed or not. The
\`react-native\` preset transforms \`^.+\\.(js|ts|tsx)$\`, which doesn't include
\`.mjs\`, and \`@rootnative/inertia\` ships \`.mjs\` in its \`dist/\`. So widening only
\`transformIgnorePatterns\` leaves the import failing with a syntax error on
\`export\` — inside \`node_modules\`, in a package the reader didn't write, which
is why it reads as a broken package rather than a missing config line.

**The transform entry needs a Babel config that transpiles ESM, and both halves
are required.** Measured on all four combinations: the transform entry with no
applicable Babel config still fails on \`export\`, because \`babel-jest\` then
passes the file through unchanged; a Babel config with no transform entry fails
too, because nothing routes \`.mjs\` to it. An Expo app already has a
\`babel.config.js\` with \`babel-preset-expo\`, so in practice the transform entry
is the missing half — but if you run Jest somewhere without one, add
\`@babel/preset-env\` targeting the current Node.

\`@material/material-color-utilities\` needs the same allowance whenever
\`createMaterialTheme\` is on a tested path; it is ESM-only too.

**Two version pins, whatever the SDK.** Both cost a debugging cycle in
a real consumer, and neither failure names its cause:

- **Jest 29, not 30.** \`jest-expo\` depends on Jest 29 packages. On Jest 30
  every suite dies with \`this._moduleMocker.clearMocksOnScope is not a function\`.
- **\`@testing-library/react-native\` 13, not 14.** Version 14 replaces
  \`react-test-renderer\` with the \`test-renderer\` package; under this preset its
  \`render\` returns an empty object while \`screen\` reports
  \`\\\`render\\\` function has not been called\`.

**Screens need the providers.** A component that reads the theme fails inside
\`useTheme\` when rendered bare. Wrap \`render\` in the same stack as the app root
(see App root setup) and export that wrapper as your test utility, rather than
repeating the providers in every file.`
}

// ============================================================
// Content: Core API (static templates)
// ============================================================

function coreContent(): string {
  return `### The MD3 names are in \`@rootnative/material3\`

\`@rootnative/core\` is the theme engine for any design system. Since \`0.3.0\` it has no MD3 theme, so an import of one of these names from it fails:

| Name | Import from |
| --- | --- |
| \`lightTheme\`, \`darkTheme\`, \`defaultTopAppBarTokens\`, \`applyRoundness\`, \`motionTransitions\`, and the types \`MaterialTheme\`, \`Colors\`, \`Typography\`, \`Shape\`, \`Spacing\`, \`Elevation\`, \`ElevationLevel\`, \`ShadowOffset\`, \`StateLayer\`, \`Motion\`, \`MotionSpring\`, \`TopAppBarTokens\` | \`@rootnative/material3/theme\` |
| \`createMaterialTheme\` | \`@rootnative/material3/create-theme\` |
| \`useDynamicTheme\`, \`getSystemColors\`, \`isDynamicColorAvailable\` | \`@rootnative/material3/dynamic-color\` |

In a project that copies components with the CLI, the themes and their types come from \`@/lib/rootnative-theme\`. \`npx rootnative doctor\` lists each old import. The upgrade guide: https://rootnative.org/ui/upgrade-0-3/

### When to pick which — theme paths

Ask this first. Every path below ends in the same \`<ThemeProvider theme={...}>\`.

| You want | Reach for |
| --- | --- |
| MD3 defaults | \`theme={lightTheme}\`, or \`theme={{ light: lightTheme, dark: darkTheme }}\` to follow the OS |
| A full MD3 palette from one brand color | \`createMaterialTheme(seed)\` from \`@rootnative/material3/create-theme\` |
| MD3 with a few token overrides | Spread over \`lightTheme\` / \`darkTheme\` (see the custom-theme example under ThemeProvider) |
| MD3 with sharper or rounder corners | The \`roundness\` option on \`createMaterialTheme\`, or \`applyRoundness()\` on an existing theme |
| A neutral look: grey surfaces, one accent color, no shadows | \`createMaterialTheme(seed, { surfaceTone: 'neutral', seedAdjustments: { secondary: 0 }, roundness: 0.5 })\`, then spread each theme and set \`elevation.level1\` to \`level5\` to \`level0\`. Use outlined variants and \`shape="square"\` on \`Button\` and \`IconButton\`, and put a border on \`Dialog\` and \`Menu\` through \`style\` |
| MD3 components plus your own tokens | Spread \`lightTheme\` in \`defineTheme<AppTheme>()\` and add a token group on the theme root |
| Your own role names, for your own components only (the library components need the MD3 roles) | \`defineTheme<MyTheme>()\` + \`useTheme<MyTheme>()\` |
| Your own role names and the library components in one app | An MD3 theme under the \`material\` key of your theme: \`{ light: { ...myLight, material: lightTheme }, dark: { ...myDark, material: darkTheme } }\`. The library components read that key. A nested provider needs the key in its own theme |
| Light/dark switching and persistence | The \`{ light, dark }\` pair + \`useThemeMode()\`; add \`storage\` to persist |
| One part of the app with its own colors | A nested \`ThemeProvider\` with its own pair (see Nested providers) |
| No light flash for dark readers of a static web export | \`schemeGuardScript\` + \`schemeGuardCss\` from \`@rootnative/core/static-export\` in the HTML shell |

### ThemeProvider

Wrap your app root to supply the theme to all components. Takes an MD3 theme, or a theme with your own role names for your own components. The components of \`@rootnative/material3\` read the MD3 color and typography roles, so they need a theme that keeps them, or an MD3 theme under the \`material\` key of yours. Always pass \`theme\`: with none, the library components use the MD3 light theme, but \`useTheme()\` returns a theme with no tokens and warns in development.

\`\`\`tsx
import { ThemeProvider } from '@rootnative/core'
import { darkTheme, lightTheme } from '@rootnative/material3/theme'

// Light theme
<ThemeProvider theme={lightTheme}>{children}</ThemeProvider>

// Dark theme
<ThemeProvider theme={darkTheme}>{children}</ThemeProvider>

// Light/dark, following the OS setting
<ThemeProvider theme={{ light: lightTheme, dark: darkTheme }}>
  {children}
</ThemeProvider>

// ...and remembering the user's override across launches
import AsyncStorage from '@react-native-async-storage/async-storage'

<ThemeProvider
  theme={{ light: lightTheme, dark: darkTheme }}
  storage={AsyncStorage}
>
  {children}
</ThemeProvider>

// Custom theme
import type { MaterialTheme } from '@rootnative/material3/theme'

const custom: MaterialTheme = {
  ...lightTheme,
  colors: { ...lightTheme.colors, primary: '#006A6A', onPrimary: '#FFFFFF' },
}
<ThemeProvider theme={custom}>{children}</ThemeProvider>
\`\`\`

Props:
- \`theme?: BaseTheme | { light: BaseTheme; dark: BaseTheme }\` — A single theme, or a light/dark pair. A pair enables \`useThemeMode()\`. No default: core has no theme of its own
- \`mode?: 'system' | 'light' | 'dark'\` — Controlled mode. Leave unset and use \`setMode()\` instead. Pair with \`onModeChange\`. On a static web export, \`'system'\` renders light on the server and while the client hydrates, then follows the OS on the render after hydration. No hydration gate is needed around it. A dark-scheme reader sees light until hydration ends; see "Static export: the dark first paint (web)". A nested provider with a pair and none of \`mode\`, \`defaultMode\` and \`storage\` follows the mode of its parent; see "Nested providers"
- \`defaultMode?: 'system' | 'light' | 'dark'\` — Initial mode when uncontrolled. Default: \`'system'\`. On a nested provider, setting it gives the provider a mode of its own
- \`onModeChange?: (mode: ThemeMode) => void\`
- \`storage?: { getItem, setItem }\` — Persists the mode. Any AsyncStorage-shaped object; sync or async. Nothing is persisted unless you pass this. On a nested provider, setting it gives the provider a mode of its own, and it overwrites the mode the root stored: every provider uses the key \`THEME_MODE_STORAGE_KEY\` (\`'rootnative.theme-mode'\`)
- \`iconResolver?: IconResolver\` — Renders string icon names. Pass \`mdiResolver\` from \`@rootnative/material3/mdi\` for MaterialDesignIcons, or your own. Without it a string name renders nothing and logs one warning. A nested provider without it uses the resolver of its parent
- \`children: ReactNode\`

### useThemeMode()

Reads and controls light/dark mode. Requires a provider given a \`{ light, dark }\` pair — it throws otherwise, since a single-theme provider has no mode to control.

Returns \`{ mode, scheme, setMode, isReady }\`:
- \`mode\` — what was asked for, including \`'system'\`
- \`scheme\` — the resolved \`'light' | 'dark'\` actually rendering. Use this to sync anything outside the theme, such as the status bar
- \`setMode(mode)\` — switches mode, and persists it when \`storage\` is set
- \`isReady\` — \`false\` until a persisted mode has loaded. Always \`true\` without \`storage\`. Gate a splash screen on it to avoid a launch flash

\`\`\`tsx
import { useThemeMode } from '@rootnative/core'
import { StatusBar } from 'expo-status-bar'

function ThemeToggle() {
  const { scheme, setMode } = useThemeMode()

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Button onPress={() => setMode(scheme === 'dark' ? 'light' : 'dark')}>
        Toggle theme
      </Button>
    </>
  )
}
\`\`\`

### useThemeScheme()

Returns the scheme that the nearest provider renders, \`'light'\` or \`'dark'\`. It never throws: under a single theme, or with no provider, it returns \`null\`. Use it in code that must work under each provider.

\`\`\`tsx
import { useThemeScheme } from '@rootnative/core'

const scheme = useThemeScheme() // 'light' | 'dark' | null
\`\`\`

### Nested providers

A second \`ThemeProvider\` inside the root one gives one part of the app its own theme, for example the colors of an image:

\`\`\`tsx
import { createMaterialTheme } from '@rootnative/material3/create-theme'

const themes = useMemo(() => {
  const { lightTheme: light, darkTheme: dark } = createMaterialTheme(seed)
  return { light, dark }
}, [seed])

<ThemeProvider theme={themes}>{children}</ThemeProvider>
\`\`\`

What a nested provider takes from its parent:
- **Icon resolver** — with no \`iconResolver\`, it uses the resolver of its parent.
- **Mode** — a nested provider with a pair, below a parent with a pair, follows the mode of the parent when it gets none of \`mode\`, \`defaultMode\` and \`storage\`. \`useThemeMode()\` below it reports the mode of the parent, and \`setMode()\` sets the mode of the parent. Pass any of the three props to give it a mode of its own.
- **Named transitions** — its \`MotionConfig\` merges with the one above, so the named transitions of the app stay.

A nested provider with a single theme has no mode, so \`useThemeMode()\` throws below it.

**An overlay carries the nested theme.** \`Dialog\`, \`Menu\`, \`Tooltip\`, \`BottomSheet\`, \`SearchView\`, the modal \`NavigationDrawer\` and the snackbar render through a \`Portal\` at the \`PortalHost\`, which is usually above the nested provider. \`Portal\` reads the theme, the mode, the icon resolver and the named transitions where you write the overlay, and provides them again at the host, so the overlay surface and every component in its content take the nested theme.

### useThemeScope() and ThemeScopeProvider

The pair that \`Portal\` uses, for content you render at another place yourself, for example through \`createPortal\` or a third-party modal. \`useThemeScope()\` reads the theme, the mode, the icon resolver and the motion config of the call site as one \`ThemeScope\` value. \`<ThemeScopeProvider scope={scope}>\` provides that value to its children, as if the providers of the call site stood there. A \`ThemeProvider\` below it inherits from it the same way it inherits from a real parent. Treat \`ThemeScope\` as opaque.

\`\`\`tsx
import { ThemeScopeProvider, useThemeScope } from '@rootnative/core'

function MyPortal({ children }) {
  const scope = useThemeScope()
  return createPortal(
    <ThemeScopeProvider scope={scope}>{children}</ThemeScopeProvider>,
    host,
  )
}
\`\`\`

### Portal and PortalHost

The overlay layer that each Root Native component package shares. In an app that uses \`@rootnative/material3\`, import \`Portal\` and \`PortalHost\` from \`@rootnative/material3\`: it is the same layer, and its \`PortalHost\` also adds a \`SafeAreaProvider\`. Import them from \`@rootnative/core\` only in an app or a package without \`@rootnative/material3\`. Core also exports \`PORTAL_LAYERS\` and \`DEFAULT_PORTAL_HOST\`. The subpath \`@rootnative/core/portal\` has the same names.

### useTheme()

Returns the current theme from the nearest \`ThemeProvider\`.

Register the type of your theme one time, in a file such as \`rootnative.d.ts\`. Then \`useTheme()\` with no type parameter returns it. Without a registration and without a type parameter, it returns \`BaseTheme\`, so \`theme.spacing.md\` is a type error.

\`\`\`ts
import type { MaterialTheme } from '@rootnative/material3/theme'

declare module '@rootnative/core' {
  interface Register {
    theme: MaterialTheme
  }
}
\`\`\`

A type parameter at the call wins over the registration:

\`\`\`tsx
import { useTheme } from '@rootnative/core'
import type { MaterialTheme } from '@rootnative/material3/theme'

// Material Design 3
const theme = useTheme<MaterialTheme>()
// theme.colors.primary, theme.typography.bodyMedium, theme.spacing.md, etc.

// Custom design system
const theme = useTheme<MyTheme>()
// theme.colors.brand, theme.typography.heading, etc.
\`\`\`

### defineTheme(theme)

Identity function that validates a custom theme object against \`BaseTheme\`. Provides type-checking and autocompletion. The theme below has its own role names, so it is for your own components. \`BaseTheme\` needs only \`colors\` and \`typography\`; the other token groups of such a theme are your own. For the library components, spread \`lightTheme\` and add your tokens beside the MD3 roles.

\`\`\`tsx
import { defineTheme } from '@rootnative/core'
import type { BaseTheme, TypographyToken } from '@rootnative/core'

interface MyColors { [key: string]: string; brand: string; background: string; text: string }
interface MyTypography { [key: string]: TypographyToken; heading: TypographyToken; body: TypographyToken }
interface MyTheme extends BaseTheme { colors: MyColors; typography: MyTypography; radius: { control: number; card: number } }

const myTheme = defineTheme<MyTheme>({
  colors: { brand: '#FF6B00', background: '#FFFFFF', text: '#1A1A1A' },
  typography: {
    heading: { fontFamily: 'Inter', fontSize: 24, fontWeight: '700', lineHeight: 32, letterSpacing: 0 },
    body: { fontFamily: 'Inter', fontSize: 16, fontWeight: '400', lineHeight: 24, letterSpacing: 0.5 },
  },
  radius: { control: 8, card: 16 },
})
\`\`\`

### createMaterialTheme(seedColor, options?)

Generates a complete MD3 light and dark theme from a single seed color. Uses Google's HCT color space via \`@material/material-color-utilities\` for spec-compliant palette generation.

Defaults are byte-identical to the upstream MD3 \`material-color-utilities\` library — pure spec output.

**Spec-aligned options:**
- \`variant?: 'tonalSpot' | 'neutral' | 'vibrant' | 'expressive' | 'fidelity' | 'content' | 'monochrome' | 'rainbow' | 'fruitSalad'\` — MD3 scheme variant (default \`'tonalSpot'\`, the Material You default on Android 12+). Each is a spec-defined recipe for deriving the palette. Use \`'monochrome'\` for spec-legal pure-grey themes, \`'vibrant'\` for high-colorfulness, etc. **Two variants move the primary hue away from your seed — see the table below.**

**Does the variant keep the seed hue?**

Ask this first if the seed is a brand color. \`expressive\` and \`fruitSalad\` rotate the primary hue by design — this is correct MD3 behavior, not a defect, but it means the generated \`primary\` isn't your brand color. Example results for the seed \`#E07A3F\` (a strong orange):

| Variant | Light \`primary\` | Keeps the seed hue? |
| --- | --- | --- |
| \`tonalSpot\` | \`#8d4e2a\` | Yes |
| \`neutral\` | — | Yes (low chroma) |
| \`vibrant\` | \`#9d4300\` | Yes |
| \`expressive\` | \`#585799\` | **No — rotates to blue-violet** |
| \`fidelity\` | \`#9b450b\` | Yes — also returns the seed as \`primaryContainer\` |
| \`content\` | \`#9b450b\` | Yes |
| \`monochrome\` | — | Yes (chroma 0) |
| \`rainbow\` | \`#984714\` | Yes |
| \`fruitSalad\` | \`#974066\` | **No — rotates to magenta** |

Use \`fidelity\`, \`content\`, or \`tonalSpot\` to keep the seed hue. Pick \`expressive\` for colorfulness only when the palette doesn't have to match a brand color.

**\`fidelity\` pins \`primaryContainer\` to the seed in both modes.** With \`variant: 'fidelity'\` the seed is returned as \`primaryContainer\` in the light theme **and** the dark theme (\`onPrimaryContainer\` stays dark in both). This is upstream MD3 fidelity behavior: the scheme holds the source color exactly. Every other container role gets darker in dark mode, so a bright container with dark text can break the surface ramp. Override \`primaryContainer\` / \`onPrimaryContainer\` for the dark theme if the ramp matters more than seed fidelity.
- \`contrastLevel?: 'standard' | 'medium' | 'high'\` — MD3 contrast preset (default \`'standard'\`). Maps to MD3 contrast values \`0 / 0.5 / 1.0\`. Use \`'medium'\` or \`'high'\` for WCAG AAA / low-vision modes.
- \`fontFamily?: string\` — Custom font family applied to all 30 typography styles (15 base + 15 emphasized). When omitted, platform defaults are used (Roboto on Android, System on iOS).
- \`roundness?: number\` — Global corner-radius multiplier. \`0\` = sharp corners, \`1\` = default MD3 (default), \`2\` = double rounding. Does not affect \`cornerNone\` or \`cornerFull\`.

**Explicit overrides (NOT part of MD3 spec — use only when no built-in \`variant\` covers your case):**
- \`surfaceTone?: 'spec' | 'neutral'\` — Default \`'spec'\` keeps the variant's neutral palette as-is. \`'neutral'\` rebuilds the neutral and neutralVariant palettes with chroma \`0\` while leaving primary/secondary/tertiary untouched. Use this for a colorful brand + OLED-near-black surfaces. For a fully spec-legal monochrome theme prefer \`variant: 'monochrome'\`.
- \`seedAdjustments?: { primary?: number, secondary?: number }\` — Per-palette HCT chroma overrides. Same hue, fresh chroma. The variant defaults are spec-defined (TonalSpot uses \`primary: 36\` / \`secondary: 16\`); only override when no \`variant\` matches your brand. Try \`variant: 'vibrant'\` first.

**Separate entry point** — keeps the ~60 kB dependency out of the main bundle:

\`\`\`tsx
import { createMaterialTheme } from '@rootnative/material3/create-theme'
import { ThemeProvider } from '@rootnative/core'

// Pure MD3 default (TonalSpot variant)
const { lightTheme, darkTheme } = createMaterialTheme('#006A6A')

// Switch MD3 variant
createMaterialTheme('#006A6A', { variant: 'vibrant' })

// Spec-legal monochrome theme
createMaterialTheme('#006A6A', { variant: 'monochrome' })

// High-contrast accessibility preset
createMaterialTheme('#006A6A', { contrastLevel: 'high' })

// Custom font + sharp corners
createMaterialTheme('#006A6A', { fontFamily: 'Inter', roundness: 0 })

// Override: keep colorful primary/secondary, flatten surfaces to pure grey
createMaterialTheme('#006A6A', { surfaceTone: 'neutral' })

// Override: per-palette chroma
createMaterialTheme('#006A6A', { seedAdjustments: { primary: 60, secondary: 32 } })

// Use it in the provider, pinned to the light theme
<ThemeProvider theme={lightTheme}>{children}</ThemeProvider>

// Or hand both to the provider and let it follow the OS. Rename on
// destructure so the pair matches the prop's { light, dark } shape.
const { lightTheme: light, darkTheme: dark } = createMaterialTheme('#006A6A')

<ThemeProvider theme={{ light, dark }}>{children}</ThemeProvider>
\`\`\`

Returns: \`{ lightTheme: MaterialTheme, darkTheme: MaterialTheme }\`

The generated themes include all 49 MD3 color roles plus shared tokens (typography, shape, spacing, stateLayer, elevation, motion, topAppBar).

No extra install is needed: \`@material/material-color-utilities\` comes bundled behind the \`create-theme\` subpath. Projects that never import the subpath never load it.

The subpath also imports nothing from \`react-native\`, so it runs in plain Node — print a palette from a script, check a theme in CI, or feed the roles to a design-token pipeline:

\`\`\`bash
node -e "import('@rootnative/material3/create-theme').then(({ createMaterialTheme }) => console.log(createMaterialTheme('#006A6A').lightTheme.colors))"
\`\`\`

### applyRoundness(roundness)

Scales the MD3 corner radius tokens by a multiplier. Returns a complete \`Shape\` object. \`cornerNone\` (0) and \`cornerFull\` (999) are never affected.

- \`roundness: 0\` — sharp corners (all intermediate tokens become 0)
- \`roundness: 1\` — default MD3 values
- \`roundness: 2\` — double the rounding

\`\`\`tsx
import { applyRoundness, lightTheme } from '@rootnative/material3/theme'

// Use with spread to override shape on an existing theme
const sharpTheme = { ...lightTheme, shape: applyRoundness(0) }

// Or with defineTheme
import { defineTheme } from '@rootnative/core'
const theme = defineTheme({ ...lightTheme, shape: applyRoundness(0.5) })
\`\`\`

### Theme type hierarchy

- \`BaseTheme\` — Generic base interface. All design systems extend this. Has \`colors: Record<string, string>\`, \`typography: Record<string, TypographyToken>\`, and an index signature for token groups of your own. It has no MD3 group.
- \`MaterialTheme\` — Material Design 3 theme. Extends \`BaseTheme\` with 49 MD3 color roles, 30 typography variants (15 base + 15 emphasized), the \`shape\`, \`spacing\`, \`stateLayer\`, \`elevation\` and \`motion\` groups, and optional \`topAppBar\` tokens.

### Theme structure

\`\`\`
BaseTheme {
  colors: Record<string, string>
  typography: Record<string, TypographyToken>
  [key: string]: unknown — token groups of your own
}

MaterialTheme extends BaseTheme {
  colors: Colors         — 49 MD3 color roles
  typography: Typography — 30 type scale variants: 15 base (displayLarge..labelSmall) + 15 MD3 Expressive emphasized (displayLargeEmphasized..labelSmallEmphasized)
  shape: Shape           — roundness, cornerNone, cornerExtraSmall, cornerSmall, cornerMedium, cornerLarge, cornerExtraLarge, cornerFull
  spacing: Spacing       — xs, sm, md, lg, xl
  elevation: Elevation   — level0..level5 (shadow properties)
  stateLayer: StateLayer — pressedOpacity, focusedOpacity, hoveredOpacity, draggedOpacity, disabledOpacity, disabledContainerOpacity
  motion: Motion         — duration, easing, and MD3 Expressive spring tokens (springFastSpatial, springDefaultSpatial, springSlowSpatial, springFastEffects, springDefaultEffects, springSlowEffects — each { tension, friction, mass })
  topAppBar?: TopAppBarTokens — horizontalPadding, titleStartInset, smallContainerHeight, mediumContainerHeight, largeContainerHeight, topRowHeight, sideSlotMinHeight, iconFrameSize, mediumTitleBottomPadding, largeTitleBottomPadding (AppBar geometry in dp)
}
\`\`\`

\`TopAppBarTokens\`: \`AppBar\` follows the Compose \`TopAppBarLayout\` geometry. The title starts at \`max(titleStartInset, horizontalPadding + leading width) + horizontalPadding\` from the start edge (16dp with no leading content, 56dp after a 48dp navigation icon), and the last action ends \`horizontalPadding\` (4dp) from the end edge. No pair of token values puts both on one wider gutter: keep the tokens and pad the bar with \`style\` (\`paddingStart: gutter - horizontalPadding - titleStartInset\`, \`paddingEnd: gutter - horizontalPadding\`).

Colors: primary, onPrimary, primaryContainer, onPrimaryContainer, primaryFixed, onPrimaryFixed, primaryFixedDim, onPrimaryFixedVariant, secondary (same pattern), tertiary (same pattern), error, onError, errorContainer, onErrorContainer, background, onBackground, surface, surfaceDim, surfaceBright, surfaceContainerLowest, surfaceContainerLow, surfaceContainer, surfaceContainerHigh, surfaceContainerHighest, onSurface, surfaceVariant, onSurfaceVariant, outline, outlineVariant, surfaceTint, shadow, scrim, inverseSurface, inverseOnSurface, inversePrimary

Typography variants: displayLarge, displayMedium, displaySmall, headlineLarge, headlineMedium, headlineSmall, titleLarge, titleMedium, titleSmall, bodyLarge, bodyMedium, bodySmall, labelLarge, labelMedium, labelSmall — each with fontFamily, fontSize, fontWeight, lineHeight, letterSpacing. Each also has an MD3 Expressive \`<name>Emphasized\` variant (same size/line height, weight one step heavier: 400→500, 500→700).

### useBreakpoint()

Returns the current MD3 window size class. Reactively updates on resize.

\`\`\`tsx
import { useBreakpoint } from '@rootnative/core'

const bp = useBreakpoint()
// 'compact' (0-599) | 'medium' (600-839) | 'expanded' (840-1199) | 'large' (1200-1599) | 'extraLarge' (1600+)
\`\`\`

### useBreakpointValue(values)

Returns a value based on the current breakpoint with cascade fallback.

\`\`\`tsx
import { useBreakpointValue } from '@rootnative/core'

const columns = useBreakpointValue({ compact: 1, medium: 2, expanded: 4 })
// compact → 1, medium → 2, expanded/large/extraLarge → 4
\`\`\`

Type: \`useBreakpointValue<T>(values: Partial<Record<Breakpoint, T>> & Record<'compact', T>): T\`

### useWindowDimensions()

Returns the window size, the same as \`useWindowDimensions\` from \`react-native\`, but hydration-safe. Use it instead of the \`react-native\` hook when a layout needs a number rather than a size class: a hero height, a carousel slot, a column count.

\`\`\`tsx
import { useWindowDimensions } from '@rootnative/core'

const { width } = useWindowDimensions()
const heroHeight = width * 0.56
\`\`\`

Type: \`useWindowDimensions(): { width: number; height: number; scale: number; fontScale: number }\`, the same type as the \`react-native\` hook

### Breakpoints and static export (web)

The three hooks are hydration-safe, so **no \`useHydrated\` gate is needed at the call site**. The \`useWindowDimensions\` hook from \`react-native\` is **not**: on a static export it keeps the layout of a 0 wide window until the reader resizes the window.

A static export (\`web.output: 'static'\`) renders on a server with no DOM, where react-native-web's \`Dimensions\` is fixed at \`width: 0\` — so every breakpoint resolves to \`compact\` and that is what ships in the HTML. React 19 does **not** repair a \`className\`/\`style\` mismatch during hydration: it adopts the server DOM, keeps it, and fires no recoverable error, so a tablet would silently keep the phone layout.

\`useWindowDimensions\` therefore reports the server's 0 by 0 window for as long as the client is hydrating, matching that markup, and switches to the measured window on the re-render React schedules once hydration finishes. \`useBreakpoint\` reads it, so it reports \`compact\` for the same span, and a breakpoint and a raw width can't disagree. On native and on a single-page web build there is no hydration, so the measured value is returned from the first render at no cost.

The practical consequence: a breakpoint-dependent layout **starts compact and widens a frame later** on a static export. The server can't know the viewport, so design the compact variant to be the honest first paint. \`Grid\` inherits the same safety for its \`columns\` and \`span\` maps, which matters because it resolves them internally and leaves a consumer nowhere to put a gate of their own. On \`@rootnative/web\` 0.2.1 and later, \`Grid\` has no such delay: it writes the cell width of each breakpoint into CSS media queries, so the HTML has the correct columns at each window width.

\`ThemeProvider\` reads the same hydration flag for \`mode="system"\`. The export server has no \`matchMedia\`, so react-native-web reports \`'light'\` there and the HTML ships the light theme. The provider keeps light while the client hydrates, then switches to the OS scheme on the same re-render as the window size. A reader with a dark system setting sees the light theme until hydration ends, which takes seconds on a phone; the next section hides it. The \`useColorScheme\` hook from \`react-native\` is **not** hydration-safe: a theme chosen from it stays light in a dark browser.

### Static export: the dark first paint (web)

react-native-web writes each theme color into the HTML as an inline style, and CSS in the HTML shell can't change an inline style. So on a static export a reader with a dark system setting sees the light page until the script downloads and hydrates: measured at 1.3 s on a fast computer and 5.5 s with a 4× CPU throttle and a 6.4 Mbit/s network, for 2.6 MB of script. A mode that \`storage\` restores loads after hydration too.

\`@rootnative/core/static-export\` hides that light page. Put its script and its CSS in the HTML shell (\`app/+html.tsx\` with Expo Router). The script must come before the body:

\`\`\`tsx
import { darkTheme } from '@rootnative/material3/theme'
import {
  schemeGuardCss,
  schemeGuardScript,
} from '@rootnative/core/static-export'

const SCHEME_GUARD_CSS = schemeGuardCss({
  background: darkTheme.colors.background,
})

// inside <head>
<script dangerouslySetInnerHTML={{ __html: schemeGuardScript() }} />
<style dangerouslySetInnerHTML={{ __html: SCHEME_GUARD_CSS }} />
\`\`\`

1. The script reads the stored mode (\`localStorage\`, key \`THEME_MODE_STORAGE_KEY\`), then the OS scheme, and writes the scheme to \`<html>\` as \`data-rootnative-scheme\` (\`SCHEME_ATTRIBUTE\`) before the body paints.
2. For the dark scheme, the CSS hides \`#root\` and paints \`background\` under it.
3. On the first render after hydration, with the stored mode loaded, \`ThemeProvider\` writes \`data-rootnative-theme-ready\` (\`THEME_READY_ATTRIBUTE\`) on \`<html>\`, and the page shows in the dark theme.

A light-scheme reader sees no change. Without JavaScript nothing is hidden. The cost: a dark-scheme reader sees content when hydration ends, so the Largest Contentful Paint is later for that reader. If the theme isn't ready after 8 s, the page shows anyway (a failed script).

Options:
- \`schemeGuardScript({ storageKey? })\` — \`storageKey?: string | null\`, default \`THEME_MODE_STORAGE_KEY\`. \`null\` reads the OS scheme only. The script can't see a mode that the app controls with \`mode\`; pass the key the app writes, or \`null\`
- \`schemeGuardCss({ background, rootSelector?, timeoutMs? })\` — \`background\`: the color under the hidden page, use the dark theme background. \`rootSelector\`: default \`'#root'\`, the element Expo hydrates into. \`timeoutMs\`: default \`8000\`
`
}

// ============================================================
// Content: CLI (static)
// ============================================================

function cliContent(): string {
  return `### Which command

| You want | Run |
| --- | --- |
| A new project from scratch | \`rootnative create\` |
| The copy-paste workflow in an existing project | \`rootnative init\` |
| Copy a component (and its dependencies) into the project | \`rootnative add <component>\` |
| Refresh installed component files from the pinned registry | \`rootnative update --all\` |
| Move to a new release — bump \`@rootnative/core\` and the registry pin | \`rootnative upgrade\` |
| See what is available and what is installed | \`rootnative list\` |
| Diagnose a broken setup | \`rootnative doctor\` |

### Commands

#### \`rootnative create [name]\`

Create a new project with Root Native UI pre-configured. Fetches the quickstart template, applies your project name to \`package.json\` and \`app.json\`, and optionally installs dependencies.

\`\`\`bash
npx rootnative create            # Interactive
npx rootnative create my-app     # With name
npx rootnative create .          # Into the current directory, named after it
npx rootnative create my-app -y  # Non-interactive, accept defaults
\`\`\`

Pass \`.\` to create the project in the directory you are already in. The project name comes from that directory's name, and the directory is never deleted — the CLI lists any file the template would overwrite and asks first (with \`-y\` it stops and changes nothing). A named project goes into a new subdirectory, and the CLI asks before it deletes an existing one.

Options:
- \`-y, --yes\` — Skip prompts and use defaults
- \`-t, --template <name>\` — Template to use (\`blank\`, \`with-router\`)
- \`--package-manager <pm>\` — Package manager to use (\`npm\`, \`yarn\`, \`pnpm\`, \`bun\`)

#### \`rootnative init\`

Copy-paste workflow — copies component source files into your project. The theme system (\`@rootnative/core\`) stays as an npm dependency.

Initialize project. Detects project type (Expo/RN), package manager, and tsconfig path aliases.

\`\`\`bash
npx rootnative init            # Interactive
npx rootnative init -y         # Non-interactive, accept defaults
npx rootnative init -y --components-alias "~/ui" --lib-alias "~/utils"
\`\`\`

Options:
- \`-y, --yes\` — Skip all prompts, use detected defaults. Overwrites existing config. Auto-installs \`@rootnative/core\`.
- \`--components-alias <alias>\` — Components install path. Default: \`@/components/ui\` (or \`~/components/ui\` if \`~/*\` alias detected in tsconfig)
- \`--lib-alias <alias>\` — Utility files path. Default: \`@/lib\` (or \`~/lib\` if \`~/*\` alias detected)
- \`--package-manager <pm>\` — Package manager to use (\`npm\`, \`yarn\`, \`pnpm\`, \`bun\`)

Creates \`rootnative.json\`:
\`\`\`json
{
  "$schema": "https://rootnative.org/ui/schema.json",
  "aliases": { "components": "@/components/ui", "lib": "@/lib" },
  "registryUrl": "https://raw.githubusercontent.com/rootnative/ui",
  "registryVersion": "v${COMPONENTS_VERSION}"
}
\`\`\`

\`init\` pins \`registryVersion\` to the \`v<version>\` git tag of the project's \`@rootnative/core\` (the installed version, or the version that \`init\` installs), so a project keeps fetching the same component sources until you run \`rootnative upgrade\` (which moves the pin to the version that it installs). It falls back to \`main\` only when npm is unreachable or when nobody pushed the tag yet.

#### \`rootnative add <components...>\`

Add components to your project. Resolves dependency graph, copies files with rewritten imports, and installs the npm packages that the project lacks: with \`npx expo install\` in an Expo project, or else in the versions that fit its React Native version.

\`\`\`bash
npx rootnative add button
npx rootnative add card chip text-field
npx rootnative add appbar      # auto-adds button + icon-button + typography
\`\`\`

Options:
- \`-f, --force\` — Overwrite existing components and utilities. Without it, \`add\` keeps each component that you have, and each \`lib/\` file that you changed. The theme file stays in both cases
- \`-d, --dry-run\` — Preview without writing files
- \`--package-manager <pm>\` — Package manager to use (\`npm\`, \`yarn\`, \`pnpm\`, \`bun\`)

**The theme file.** The first \`add\` writes \`rootnative-theme.ts\` into the \`lib/\` directory: \`lightTheme\`, \`darkTheme\`, \`defaultTopAppBarTokens\`, \`applyRoundness\` and the MD3 types (\`MaterialTheme\`, \`Colors\`, …). The copied components import from it. The project owns it: edit the colors in it, and no CLI command overwrites it. In a project that copies components, import the themes from there:

\`\`\`tsx
import { ThemeProvider } from '@rootnative/core'
import { darkTheme, lightTheme } from '@/lib/rootnative-theme'

<ThemeProvider theme={{ light: lightTheme, dark: darkTheme }}>
  <App />
</ThemeProvider>
\`\`\`

#### \`rootnative update [components...]\`

Update installed components to latest registry version. Give component names or \`--all\`. An update overwrites local changes in these files, but not in the theme file: \`update\` only adds that one when it's missing.

Options:
- \`-y, --yes\` — Skip confirmation prompt
- \`-a, --all\` — Update all installed components
- \`-d, --dry-run\` — Show diff without applying

#### \`rootnative upgrade\`

Upgrade \`@rootnative/core\` to the newest version of its line (the versions with the same first two digits, such as \`0.1.x\`), and install any new peer dependencies. \`@rootnative/material3\`, \`@rootnative/components\` and \`@rootnative/icons\` move with it, when the project has them. It works in a project with no \`rootnative.json\` too. A newer line can have breaking changes, so \`upgrade\` only tells you about it.

\`\`\`bash
npx rootnative upgrade         # Interactive — shows plan and prompts before installing
npx rootnative upgrade -y      # Non-interactive — skip confirmation
\`\`\`

Options:
- \`-y, --yes\` — Skip confirmation prompt, also the one of \`--all\`
- \`-a, --all\` — Also update the installed component files, not just the package
- \`--latest\` — Move to the newest line, also across a breaking change. Run it with the newest CLI, \`npx rootnative@latest upgrade --latest --all\`, then run \`npx rootnative@latest doctor\`
- \`--package-manager <pm>\` — Package manager to use (\`npm\`, \`yarn\`, \`pnpm\`, \`bun\`)

What it does:
1. Reads the installed \`@rootnative/core\` version from \`node_modules\`
2. Finds the newest version of that line on npm (with \`--latest\`, the newest version), and tells you about a newer line
3. Compares peer dependencies between the installed and new versions, and warns when the new version needs another React Native version
4. Shows a plan: version bump, new required peer deps, changed version ranges, removed deps
5. Upgrades \`@rootnative/core\` and installs any new required peer dependencies in one step. When the new version needs another \`@rootnative/inertia\`, the same install moves inertia and its adapters
6. Reports optional peer deps that aren't installed (doesn't auto-install optional deps)
7. Lists peer deps that are no longer required so you can remove them manually
8. Pins \`registryVersion\` to the release tag of the new version, so later \`add\`/\`update\` calls fetch matching sources
9. With \`-a, --all\`, also updates the installed component files

#### \`rootnative list\`

Show available components with install status.

#### \`rootnative doctor\`

Check project health: config validity, core installation, RN version, file integrity, peer deps, and imports of the MD3 names from \`@rootnative/core\` and \`@rootnative/dynamic-color\` (with the file, the line and the new import of each one, and the total of the lines and the files; a failure with core \`0.3.0\` or later, and a preview of the work with a core older than \`0.2.4\`). Fails for an import from \`@rootnative/components\` in a project that doesn't have that package. Lists each \`useTheme()\` with no type, and each \`ThemeProvider\` with no \`theme\` when the app calls \`useTheme\`.

\`--fix\` writes the changes that the check of the MD3 names only lists: it changes each import of a moved name in the files of the app (and each import from \`@rootnative/components\` when the project doesn't have that package), and with \`@rootnative/core\` \`0.3.1\` or later it adds \`rootnative.d.ts\`, which registers the theme type. It changes no copied component, and it adds no \`theme\` to a \`ThemeProvider\`.

Fails when the installed \`@rootnative/inertia\` is outside the range of the installed core, and prints the install command that fixes it.

Fails when the installed \`@rootnative/core\`, \`@rootnative/material3\`, \`@rootnative/components\` and \`@rootnative/icons\` don't fit each other, for example after an update of only one of them. It prints the install command that puts them on one line.
`
}

// ============================================================
// Content: Utils (static — package is private, not published)
// ============================================================

function utilsContent(): string {
  return `## @rootnative/utils

Shared utilities used by \`@rootnative/material3\` and available for custom component development.

> **Not published to npm.** \`@rootnative/utils\` is a private workspace package —
> \`npm install @rootnative/utils\` will 404. Do not add it to a project's
> dependencies. These helpers reach user projects only as source files copied by
> the CLI (\`rootnative add\`) into the configured \`lib/\` directory, where they are
> imported from that local path (e.g. \`@/lib/rootnative-utils\`) rather than from
> the package name. The import below shows the API as it exists inside this repo.

\`\`\`tsx
import { alphaColor, blendColor, elevationStyle, renderIcon, transformOrigin, selectRTL } from '@rootnative/utils'
\`\`\`

### Color helpers

- \`alphaColor(color: string, alpha: number): string\` — Converts hex color to \`rgba(...)\` with the given alpha (clamped 0–1). Returns the input unchanged if parsing fails.
- \`blendColor(base: string, overlay: string, overlayAlpha: number): string\` — Blends two hex colors by mixing RGB channels at the given overlay opacity. Returns \`rgb(...)\`.

### Elevation

- \`elevationStyle(level: ElevationLevel): ViewStyle\` — Converts an MD3 elevation level into platform-appropriate shadow styles. Uses \`boxShadow\` on the web, \`shadow*\` + \`elevation\` on native.

> **Gotcha:** the return shape differs by platform. Both are typed as \`ViewStyle\`, but spreading the result and overriding individual \`shadow*\` props silently no-ops on the web — the shadow is baked into the \`boxShadow\` string. To customize, modify the \`ElevationLevel\` before calling, or branch on \`Platform.OS\`.

### RTL support

- \`transformOrigin(vertical?: 'top' | 'center' | 'bottom'): string\` — Returns \`"left top"\` or \`"right top"\` based on RTL layout direction. Used for label animations.
- \`selectRTL<T>(ltr: T, rtl: T): T\` — Picks a value based on layout direction.

### Icon rendering

- \`renderIcon(source: IconSource | null | undefined, props: IconRenderProps, resolver: IconResolver | null | undefined): ReactNode\` — Renders any \`IconSource\`. A string name goes to the resolver; without one it renders \`null\` and logs one warning per process. An element is returned as is; a function is called with \`props\`. Place the result under an \`aria-hidden\` node.

### Test helper (subpath export)

\`\`\`tsx
import { renderWithTheme } from '@rootnative/utils/test'
\`\`\`

- \`renderWithTheme(ui: ReactElement, options?: RenderOptions)\` — Wraps \`@testing-library/react-native\`'s \`render\` with \`ThemeProvider\`.
`
}

// ============================================================
// Content: Icons & Code Style (static footers)
// ============================================================

function iconsContent(): string {
  return `## Icons

Every icon prop accepts an \`IconSource\` (\`import type { IconSource } from '@rootnative/core'\`) — one of three forms:

1. **String name** — resolved through the theme's \`iconResolver\`. Pass \`mdiResolver\` from \`@rootnative/material3/mdi\` for \`MaterialDesignIcons\` (browse names at https://pictogrammers.com/library/mdi/), or another resolver. Without a resolver a string name renders nothing and logs one warning.
2. **ReactElement** — a pre-rendered icon (\`leadingIcon={<Check size={18} color="#fff" />}\`). The component doesn't override size/color.
3. **Render function** — \`(props: { size: number; color?: string }) => ReactNode\`. Receives the component's resolved icon size and color, so the icon stays consistent with theme/variant state.

Per-call elements/functions always take precedence over the resolver. Only \`@rootnative/material3/mdi\` imports \`@react-native-vector-icons/material-design-icons\`; the root entry and every other subpath don't. An app with its own resolver never installs the package, and a bundler without Expo needs no alias (docs page: Web without Expo).

### When to pick which

| Situation | Reach for |
| --- | --- |
| MaterialDesignIcons names (\`@react-native-vector-icons/material-design-icons\`) | \`mdiResolver\` from \`@rootnative/material3/mdi\` |
| Lucide icons | \`createLucideResolver\` |
| Phosphor icons | \`createPhosphorResolver\` |
| Any other \`@react-native-vector-icons/*\` set (Ionicons, FontAwesome, …), or the MDI \`/static\` export | \`createVectorIconsResolver\` |
| Your own SVGs, SF Symbols, or a one-off mapping | A manual \`IconResolver\` function — no adapter package needed |
| A custom resolver, but existing call sites still use MDI names | \`withLegacyMdiFallback(resolver)\` |

**Do not use \`@expo/vector-icons\`.** Expo is retiring it (https://expo.dev/blog/moving-away-from-expo-vector-icons). Use the \`@react-native-vector-icons/*\` package of the same icon family, and run \`npx @react-native-vector-icons/codemod\` to rewrite app code that imports the old package. Do not keep both installed: they register the same font, and the glyphs render as \`?\`. An \`@expo/vector-icons\` set also fails to type-check as the \`IconSet\` of \`createVectorIconsResolver\` (TS2322), because the set is a class.

### \`@rootnative/icons\` adapter package (v${ICONS_VERSION})

Built-in resolver factories for the most common React Native icon libraries. Install only the icon library you actually use. Lucide and Phosphor are optional peer deps. \`createVectorIconsResolver\` takes the \`@react-native-vector-icons/*\` set you pass, so the package declares no peer for it.

\`\`\`bash
pnpm add @rootnative/icons
\`\`\`

| Helper | For |
|--------|-----|
| \`createLucideResolver({ icons })\` | [Lucide](https://lucide.dev) (\`lucide-react-native\`) |
| \`createPhosphorResolver({ icons })\` | [Phosphor](https://phosphoricons.com) (\`phosphor-react-native\`) |
| \`createVectorIconsResolver({ IconSet })\` | Any \`@react-native-vector-icons/*\` set (\`Ionicons\`, \`FontAwesome7\`, …). Not an \`@expo/vector-icons\` set |
| \`withLegacyMdiFallback(resolver)\` | Wrap any custom resolver to add MDI-name compatibility |

#### Lucide

\`\`\`tsx
import { ThemeProvider } from '@rootnative/core'
import { createLucideResolver } from '@rootnative/icons'
import { Check, Search, ArrowRight } from 'lucide-react-native'

const resolver = createLucideResolver({
  icons: { check: Check, search: Search, 'arrow-right': ArrowRight },
  mdiCompat: true,        // accept legacy MDI names like "magnify"
  strokeWidth: 1.75,      // optional — Lucide default is 2
})

<ThemeProvider iconResolver={resolver}>{children}</ThemeProvider>
\`\`\`

#### Phosphor

\`\`\`tsx
import { ThemeProvider } from '@rootnative/core'
import { createPhosphorResolver } from '@rootnative/icons'
import { Check, MagnifyingGlass } from 'phosphor-react-native'

const resolver = createPhosphorResolver({
  icons: { Check, MagnifyingGlass },
  weight: 'regular',     // 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone'
  mdiCompat: true,
})
\`\`\`

#### \`@react-native-vector-icons/*\`

\`\`\`tsx
import { Ionicons } from '@react-native-vector-icons/ionicons'
import { createVectorIconsResolver } from '@rootnative/icons'

const resolver = createVectorIconsResolver({
  IconSet: Ionicons,
  aliases: { check: 'checkmark', close: 'close', 'arrow-right': 'arrow-forward' },
})
\`\`\`

#### Custom resolver + MDI compatibility

\`withLegacyMdiFallback\` wraps any \`IconResolver\` so that legacy MaterialDesignIcons names (\`magnify\`, \`pencil\`, \`dots-vertical\`, …) are rewritten to the wrapped resolver's vocabulary. The base resolver is always tried first; the alias map is consulted only when the base returns \`null\`.

\`\`\`tsx
import { withLegacyMdiFallback } from '@rootnative/icons'
import type { IconResolver } from '@rootnative/core'

const baseResolver: IconResolver = (name, { size, color }) => {
  const Svg = mySvgIcons[name]
  return Svg ? <Svg width={size} height={size} fill={color} /> : null
}

// target: 'lucide' | 'phosphor' | Record<string, string>
const resolver = withLegacyMdiFallback(baseResolver, { target: 'lucide' })
\`\`\`

The first call with each legacy name emits a one-time \`console.warn\` so you know which call sites still need migrating. Pass \`warn: false\` to suppress.

#### Adapter options reference

All three name-mapped adapters (Lucide / Phosphor) accept:

- \`icons: Record<string, IconComponent>\` — required. Names you'll pass to component props.
- \`mdiCompat?: boolean | Record<string, string | null>\` — \`true\` enables the built-in MDI alias map; an object merges/overrides entries (\`null\` to suppress).
- \`onMissing?: 'warn' | 'silent' | IconResolver\` — what to do when a name isn't registered. Defaults to \`'warn'\` (one-time \`console.warn\` per missing name). Pass another resolver to delegate.

Lucide-specific: \`strokeWidth?: number\`. Phosphor-specific: \`weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone'\`.

#### Manual resolver (no adapter package)

You don't need \`@rootnative/icons\` at all — \`iconResolver\` accepts any \`(name, { size, color }) => ReactNode\` function:

\`\`\`tsx
import { ThemeProvider } from '@rootnative/core'
import type { IconResolver } from '@rootnative/core'
import { Check, Heart } from 'lucide-react-native'

const icons = { check: Check, heart: Heart }

const lucide: IconResolver = (name, { size, color }) => {
  const Icon = icons[name as keyof typeof icons]
  return Icon ? <Icon size={size} color={color} /> : null
}

<ThemeProvider iconResolver={lucide}>{/* string icon names route to Lucide */}</ThemeProvider>
\`\`\`

Reach for the adapter package when you want \`mdiCompat\`, \`onMissing\` warning behavior, or a typed options surface; reach for the manual form for one-offs and SF Symbols / SVG sprite sheets.
`
}

function codeStyleContent(): string {
  return `## Code style

- No semicolons, single quotes, trailing commas
- TypeScript strict mode
- Subpath imports preferred: \`@rootnative/material3/button\` over \`@rootnative/material3\`
`
}

// ============================================================
// File Generators
// ============================================================

function generateCoreLlms(): string {
  return `# @rootnative/core — Theme System for React Native

> Version: ${CORE_VERSION}
> Peer deps: react ${CORE_REACT}, react-native ${CORE_RN}, @rootnative/inertia ${CORE_INERTIA_PEER} (required — every animation runs on it)
> No theme of its own: the MD3 themes and createMaterialTheme are in @rootnative/material3

## Quick Start

\`\`\`tsx
import { ThemeProvider } from '@rootnative/core'
import { lightTheme } from '@rootnative/material3/theme'

export default function App() {
  return (
    <ThemeProvider theme={lightTheme}>
      {/* Your app */}
    </ThemeProvider>
  )
}
\`\`\`

## API

${coreContent()}
`
}

/**
 * The themes of `@rootnative/material3`. The options of `createMaterialTheme`
 * and the token structure are in the content of `@rootnative/core`.
 */
function themesContent(): string {
  return `## Themes

- \`@rootnative/material3/theme\` — the values \`lightTheme\`, \`darkTheme\`, \`applyRoundness\`, \`defaultTopAppBarTokens\` and \`motionTransitions\`, and the types \`MaterialTheme\`, \`Colors\`, \`Typography\`, \`Shape\`, \`Spacing\`, \`StateLayer\`, \`Elevation\`, \`ElevationLevel\`, \`ShadowOffset\`, \`Motion\`, \`MotionSpring\` and \`TopAppBarTokens\`. The root entry doesn't export them: its \`Typography\` is the component.
- \`@rootnative/material3/create-theme\` — \`createMaterialTheme(seedColor, options?)\`, which makes a light and a dark theme from one color.
- \`ThemeProvider\`, \`useTheme\` and \`defineTheme\` come from \`@rootnative/core\`. Its \`llms.txt\` has the options of \`createMaterialTheme\` and each theme token.
`
}

function componentsBody(): string {
  return `## App root setup

${appRootContent()}

## Jest setup

${jestSetupContent()}

## The animation layer lives in a separate package

Every animation runs on \`@rootnative/inertia\`, which ships its own reference at
\`node_modules/@rootnative/inertia/llms.txt\`. Read it when an example here uses a
symbol this file doesn't define — \`Motion.*\`, \`useScroll\`, \`Presence\`,
\`MotionConfig\` and the value-layer hooks are all documented there, not here.

\`Motion\` and the hooks are exported from the **package root**:

\`\`\`tsx
import { Motion, useScroll } from '@rootnative/inertia'
\`\`\`

inertia's subpaths (\`./view\`, \`./scroll-view\`, \`./flat-list\`, …) exist for
tree-shaking and export differently named symbols (\`MotionScrollView\`, not
\`Motion.ScrollView\`). There is no \`@rootnative/inertia/motion\`.

## Usage

${componentsContent()}

---

${iconsContent()}
---

${themesContent()}
---

${dynamicColorContent()}`
}

const COMPONENTS_PEERS = `@rootnative/core ${COMPONENTS_CORE_PEER}, @rootnative/inertia ${COMPONENTS_INERTIA_PEER} (required — every animation runs on it), react ${COMPONENTS_REACT}, react-native ${COMPONENTS_RN}, react-native-safe-area-context ${COMPONENTS_SAFE_AREA}, react-native-reanimated ${COMPONENTS_REANIMATED}, react-native-worklets ${COMPONENTS_WORKLETS} (Expo SDK ${EXPO_SDK} configures its Babel plugin automatically; on bare React Native add react-native-worklets/plugin last in babel.config.js)`

function optionalPeerNotes(): string {
  return `> Optional peer: @react-native-vector-icons/material-design-icons ${COMPONENTS_VECTOR_ICONS} (plus expo-font on Expo), imported only by the @rootnative/material3/mdi subpath (mdiResolver, the MaterialDesignIcons resolver for string icon names). An app with its own iconResolver doesn't install it
> Do not use @expo/vector-icons: Expo is retiring it, and it registers the same font, so the glyphs render as ?. Use @react-native-vector-icons/* (see Icons)`
}

function generateMaterial3Llms(): string {
  return `# @rootnative/material3 — Material Design 3 for React Native

> Version: ${MATERIAL3_VERSION}
> Peer deps: ${COMPONENTS_PEERS}
${optionalPeerNotes()}

${componentsBody()}`
}

/**
 * An app on `@rootnative/components` reads this file. The package re-exports
 * `@rootnative/material3`, so only the package name differs.
 */
function generateComponentsLlms(): string {
  const body = `${optionalPeerNotes()}

${componentsBody()}`.replaceAll(
    '@rootnative/material3',
    '@rootnative/components',
  )
  return `# @rootnative/components — MD3 UI Components for React Native

> In a new app, install \`@rootnative/material3\` and import from it: the same names and the same subpaths. An app that imports from \`@rootnative/components\` keeps working.
> Version: ${COMPONENTS_VERSION}
> Peer deps: @rootnative/material3 ${COMPONENTS_MATERIAL3_PEER} (the code that this package exports; npm and pnpm install it for you, and with Yarn you add it by hand)
> Peer deps of @rootnative/material3: ${COMPONENTS_PEERS}
${body}`
}

function generateCliLlms(): string {
  return `# @rootnative/cli — CLI for Root Native UI

> Version: ${CLI_VERSION}
> Binary: \`rootnative\`
> Requirements: Node ${CLI_NODE}

## CLI (\`rootnative\`)

${cliContent()}`
}

function generateIconsLlms(): string {
  return `# @rootnative/icons — Icon Library Adapters for Root Native UI

> Version: ${ICONS_VERSION}
> Peer deps: @rootnative/core ${ICONS_CORE_PEER}, react ${ICONS_REACT}, react-native ${ICONS_RN}
> Optional peer deps: lucide-react-native, phosphor-react-native; createVectorIconsResolver takes any @react-native-vector-icons/* set you install
> Do not use @expo/vector-icons: Expo is retiring it, and its sets don't type-check as an IconSet. Use the @react-native-vector-icons/* package of the same icon family

Built-in resolver factories that plug into the theme's \`iconResolver\`. Install only the icon library you actually use — each is declared as an optional peer dep.

\`\`\`bash
pnpm add @rootnative/icons
\`\`\`

${iconsContent()}`
}

// ============================================================
// @rootnative/material3/dynamic-color
// ============================================================

function dynamicColorContent(): string {
  return `## Dynamic color (Material You)

On Android 12 and later, \`@rootnative/material3/dynamic-color\` gives the system color palette to your themes: the colors that Android makes from the wallpaper, or that the user picks in Settings.

\`\`\`bash
npx expo install @expo/ui
\`\`\`

It reads the palette through the native module of \`@expo/ui\`, so the app needs Expo modules. Expo Go has the module built in. A development build or a release build needs a new build after the install. Don't import \`@expo/ui\` for this: the subpath never loads its JS.

\`\`\`tsx
import { ThemeProvider } from '@rootnative/core'
import { darkTheme, lightTheme } from '@rootnative/material3/theme'
import { useDynamicTheme } from '@rootnative/material3/dynamic-color'

export default function Root() {
  const theme = useDynamicTheme({ light: lightTheme, dark: darkTheme })

  return (
    <ThemeProvider theme={theme} defaultMode="system">
      <App />
    </ThemeProvider>
  )
}
\`\`\`

### API

- \`useDynamicTheme<T extends ThemePair>(fallback: T): T\` — takes a \`{ light, dark }\` pair and returns it with the system colors in \`colors\` of each theme. It replaces only \`colors\`. A color role that Android doesn't have (\`shadow\`, or a role of your own) stays as your theme sets it. It reads the palette in the first render and each time the app comes back to the foreground, and it returns the same object while nothing changes. Where no system palette exists, it returns \`fallback\` itself.
- \`getSystemColors(): SystemColorPair | null\` — the system colors for the light and for the dark scheme, outside React. Each call reads the palette again.
- \`isDynamicColorAvailable(): boolean\` — \`true\` on Android 12 and later in an app that has \`@expo/ui\`.
- \`SystemColors\` — \`Omit<Colors, 'shadow'>\`: the 48 MD3 color roles that Android gives. \`SystemColorPair\` — \`{ light: SystemColors; dark: SystemColors }\`.

### Where it applies

| Where the app runs | Result |
| --- | --- |
| Android 12 and later | The system palette |
| Android 11 and earlier | The fallback pair |
| iOS and the web | The fallback pair |

- Pass a pair, not one theme. A pair from \`createMaterialTheme\` works: rename \`lightTheme\` and \`darkTheme\` to \`light\` and \`dark\`.
- Light and dark mode stay with \`ThemeProvider\` (\`mode\`, \`defaultMode\`, \`useThemeMode\`).
- The error roles (\`error\`, \`onError\`, \`errorContainer\`, \`onErrorContainer\`) are the MD3 default colors: Android has no system palette for them.
- A missing native module doesn't throw. The theme keeps its colors, and a development build prints one warning.
- Expo Router loads \`@expo/ui\` for \`Stack.Toolbar\` on Android when the package is installed: about 320 KB more in the Android bundle. The theming docs have a Metro rule that leaves it out: https://rootnative.org/ui/theming#bundle-size-with-expo-router
`
}

// ============================================================
// @rootnative/seo
// ============================================================

function seoContent(): string {
  return `## SEO for the web export

\`@rootnative/seo\` writes what a crawler reads from a web export: the head of each page, the JSON-LD, the sitemap, and \`robots.txt\`. Its guide and its API are in the docs of \`@rootnative/web\`: https://rootnative.org/web/seo/why/. Its \`llms.txt\` ships in \`node_modules/@rootnative/seo/llms.txt\`.

In a Root Native UI app, pass \`level\` to \`Typography\` for a heading, in place of \`Heading\` from \`@rootnative/seo/react\`, and pass \`titleLevel\` to \`AppBar\` when another heading is the page heading.`
}

function generateFullLlms(): string {
  return `# Root Native UI — Full API Reference

> React Native components in your design. Material Design 3 is the default look, and you can change the theme, one component, or its source code.
> Versions: \`@rootnative/core\` ${CORE_VERSION} · \`@rootnative/material3\` ${MATERIAL3_VERSION} · \`@rootnative/icons\` ${ICONS_VERSION} · \`@rootnative/cli\` ${CLI_VERSION}
> Requirements: react-native ${COMPONENTS_RN}, react ${COMPONENTS_REACT}, Expo SDK ${EXPO_SDK}
> Platforms: iOS, Android, and web on \`@rootnative/web\` (recommended) or \`react-native-web\` (web also needs \`react-dom\`). Web without Expo (Vite, webpack, Electron) needs the config in the "Web without Expo" section below. Electron, macOS, Windows, and other React Native hosts are not tested.
> Peer deps: \`react-native-safe-area-context ${COMPONENTS_SAFE_AREA}\`, \`react-native-reanimated ${COMPONENTS_REANIMATED}\`, \`react-native-worklets ${COMPONENTS_WORKLETS}\` (Reanimated 4 runtime — Expo SDK ${EXPO_SDK} configures its Babel plugin automatically; on bare React Native add \`react-native-worklets/plugin\` last in \`babel.config.js\`)
> Optional peer: \`@react-native-vector-icons/material-design-icons ${COMPONENTS_VECTOR_ICONS}\` (plus \`expo-font\` on Expo), imported only by the \`@rootnative/material3/mdi\` subpath (\`mdiResolver\`, the MaterialDesignIcons resolver for string icon names). An app with its own \`iconResolver\` doesn't install it
> Do not use \`@expo/vector-icons\`: Expo is retiring it, and it registers the same font, so the glyphs render as \`?\`. Use \`@react-native-vector-icons/*\` (see Icons)

---

## Quick Start (new project)

\`\`\`bash
npx rootnative create my-app
cd my-app
npx expo start
\`\`\`

The \`create\` command creates a ready-to-run Expo project with \`ThemeProvider\`, example components (Box, Column, Typography, Card), and all dependencies pre-configured. Two templates: \`blank\` (the default) and \`with-router\`, which adds Expo Router.

Interactive prompts: template, project name, display name (shown on home screen), package manager (npm/yarn/pnpm/bun), install dependencies.

Options:
- \`-y, --yes\` — Skip the optional prompts (template: \`blank\`, pm: \`npm\`, auto-install). The project name is still prompted for unless you pass it as an argument.

Pass name directly: \`npx rootnative create my-app\`

## Installation (existing project)

\`\`\`bash
pnpm add @rootnative/core @rootnative/material3 @rootnative/inertia react-native-safe-area-context react-native-svg react-native-reanimated react-native-worklets @react-native-vector-icons/material-design-icons
\`\`\`

Each package in this line is required, except the icon font. \`ThemeProvider\` imports \`@rootnative/inertia\`, and inertia imports Reanimated, so each app needs Reanimated and Worklets.

On Expo, add \`expo-font\` too: the icon font loads through it at run time. On the web, an app whose \`main\` is \`expo/AppEntry.js\` also needs \`import 'expo-font'\` once in \`App.tsx\`, or each icon draws as an empty box. On bare React Native, don't install \`expo-font\`. Run \`npx rnvi-update-plist package.json ios/<AppName>/Info.plist\` and \`pod install\`, then build the app again: the native build embeds the icon font.

Reanimated 4 runs on \`react-native-worklets\` (installed above). Expo SDK ${EXPO_SDK} bundles its Babel plugin — nothing to configure. On bare React Native, add \`'react-native-worklets/plugin'\` last in \`babel.config.js\` plugins.

---

## App root setup

${appRootContent()}

---

## Jest setup

${jestSetupContent()}

---

## Web without Expo

${webWithoutExpoContent()}

---

## CLI (\`rootnative\`)

${cliContent()}
---

${utilsContent()}
---

## @rootnative/core

${coreContent()}
---

## @rootnative/material3

${themesContent()}
${componentsContent()}

---

${iconsContent()}
---

${dynamicColorContent()}
---

${seoContent()}

---

${codeStyleContent()}`
}

// ============================================================
// Main
// ============================================================

console.log('Building LLM documentation...\n')

const outputs = [
  { file: 'packages/core/llms.txt', content: generateCoreLlms() },
  { file: 'packages/material3/llms.txt', content: generateMaterial3Llms() },
  { file: 'packages/components/llms.txt', content: generateComponentsLlms() },
  { file: 'packages/cli/llms.txt', content: generateCliLlms() },
  { file: 'packages/icons/llms.txt', content: generateIconsLlms() },
  { file: 'docs/static/llms-full.txt', content: generateFullLlms() },
]

for (const { file, content } of outputs) {
  const fullPath = path.join(ROOT, file)
  fs.mkdirSync(path.dirname(fullPath), { recursive: true })
  fs.writeFileSync(fullPath, content)
  console.log(`  Wrote ${file}`)
}

console.log(
  `\nLLM documentation build complete. ${outputs.length} files generated.`,
)
