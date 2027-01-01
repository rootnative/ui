import fs from 'fs'
import path from 'path'
import type * as Preset from '@docusaurus/preset-classic'
import type { Config } from '@docusaurus/types'
import { analyticsScript } from './analytics'

interface WorkspacePackage {
  version: string
  peerDependencies?: Record<string, string>
}

function readWorkspacePackage(dir: string): WorkspacePackage {
  return JSON.parse(
    fs.readFileSync(
      path.resolve(__dirname, `../packages/${dir}/package.json`),
      'utf8',
    ),
  ) as WorkspacePackage
}

// Docusaurus resolves `baseUrl` for `favicon` and `themeConfig.image`, but not
// for `headTags` hrefs — those are emitted verbatim, so they have to be built
// from the same constant rather than hard-coded.
const baseUrl = '/ui/'

// Inter is in `static/fonts/` and the page preloads it, so the first paint has
// it. A font that loads late changes the line breaks and moves the page. The
// files and the ranges are from `@fontsource-variable/inter` 5.3.2.
const interFontFaces = ['latin', 'latin-ext']
  .map(
    (subset) => `@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-display: swap;
  font-weight: 100 900;
  src: url(${baseUrl}fonts/inter-${subset}-wght-normal.woff2) format('woff2');
  unicode-range: ${
    subset === 'latin'
      ? 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
      : 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF'
  };
}`,
  )
  .join('\n')

// The demo is a separate app, so the client router shows a 404 for it.
// `_top` makes Docusaurus render a plain link that loads the page in the
// same tab.
const demoLink = { href: '/demo/', target: '_top' }

// deploy-web.yml builds the docs of this line from the branch
// `release/<line>` and serves them at `<baseUrl><line>/`. Keep this value
// equal to `ARCHIVED_LINE` in that workflow.
const archivedLine = '0.2.x'

const material3Pkg = readWorkspacePackage('material3')

const currentLine = `${material3Pkg.version.split('.').slice(0, 2).join('.')}.x`

// Snack encodes dependencies as a comma-separated `name@spec` list, so every
// spec has to be a single whitespace-free token. Take the lowest version the
// inertia peer range (`~x.y.z`) allows. It is always published, always
// compatible, and always atomic.
const inertiaPeer =
  material3Pkg.peerDependencies?.['@rootnative/inertia'] ?? '0.1.0'
const inertiaVersion = inertiaPeer.trim().split(/\s+/)[0].replace(/^\D+/, '')

// Snack runs a sample on its own default SDK unless the URL names one, and
// that default can be older than the packages support. The example app is on
// the SDK the library is tested with, so read the major from its `expo` pin.
const exampleExpo = (
  JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '../example/package.json'), 'utf8'),
  ) as { dependencies: Record<string, string> }
).dependencies.expo
const snackSdkVersion = `${exampleExpo.replace(/^\D+/, '').split('.')[0]}.0.0`

const config: Config = {
  // Versions the Snack previews boot with, read from the workspace at build
  // time. The release workflow bumps these package.json files and pushes to
  // main before the docs redeploy, so live examples always match the latest
  // published packages. A hardcoded pin here rots silently — it sat three
  // alphas behind before this was wired up.
  customFields: {
    snackVersions: {
      material3: material3Pkg.version,
      core: readWorkspacePackage('core').version,
      inertia: inertiaVersion,
      sdk: snackSdkVersion,
    },
  },

  title: 'Root Native UI',
  tagline:
    'React Native components in your design. Material Design 3 is the default, and you can change the theme, a component, or its source.',
  url: 'https://rootnative.org',
  baseUrl,
  // GitHub Pages serves a page at its address with a final slash and sends
  // the address without one there with a 301. The links, the canonical tags
  // and the sitemap must name the final address.
  trailingSlash: true,
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',

  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },
  favicon: 'img/favicon.ico',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  headTags: [
    {
      tagName: 'link',
      attributes: {
        rel: 'apple-touch-icon',
        sizes: '180x180',
        href: `${baseUrl}img/favicon.png`,
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'preload',
        as: 'font',
        type: 'font/woff2',
        href: `${baseUrl}fonts/inter-latin-wght-normal.woff2`,
        crossorigin: 'anonymous',
      },
    },
    {
      tagName: 'style',
      attributes: {},
      innerHTML: interFontFaces,
    },
    {
      tagName: 'link',
      attributes: { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossorigin: 'anonymous',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap',
      },
    },
    {
      tagName: 'script',
      attributes: {},
      innerHTML: analyticsScript,
    },
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: '/',
          editUrl: 'https://github.com/rootnative/ui/edit/main/docs/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  clientModules: ['./src/clientModules/defaultPackageManager.js'],

  plugins: [
    [
      'docusaurus-plugin-react-docgen-typescript',
      {
        src: [
          path.resolve(__dirname, '../packages/material3/src/**/*.{ts,tsx}'),
          path.resolve(__dirname, '../packages/core/src/**/*.{ts,tsx}'),
        ],
        global: true,
        parserOptions: {
          shouldExtractLiteralValuesFromEnum: true,
          shouldRemoveUndefinedFromOptional: true,
          propFilter: (prop: { parent?: { fileName: string } }) => {
            if (prop.parent) {
              return !prop.parent.fileName.includes('node_modules')
            }
            return true
          },
        },
      },
    ],
  ],

  themes: [
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        docsRouteBasePath: '/',
        indexBlog: false,
      },
    ],
  ],

  themeConfig: {
    colorMode: {
      respectPrefersColorScheme: true,
    },
    image: 'img/social-card.png',
    navbar: {
      title: 'Root Native UI',
      logo: {
        alt: 'Root Native UI',
        src: 'img/logo.svg',
        srcDark: 'img/logo-dark.svg',
      },
      hideOnScroll: true,
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'docs',
          label: 'Docs',
          position: 'left',
        },
        {
          to: '/theming',
          label: 'Theming',
          position: 'left',
        },
        {
          to: '/cli',
          label: 'CLI',
          position: 'left',
        },
        {
          type: 'dropdown',
          label: currentLine,
          position: 'right',
          items: [
            { label: currentLine, to: '/' },
            // A full address: a relative one gets the `baseUrl` of the site that
            // renders it, and the archive of this line has another one.
            {
              label: archivedLine,
              href: `https://rootnative.org${baseUrl}${archivedLine}/`,
              target: '_top',
            },
          ],
        },
        {
          ...demoLink,
          label: 'Demo',
          position: 'right',
        },
        {
          href: 'https://github.com/rootnative/ui',
          position: 'right',
          className: 'navbar-github-link',
          'aria-label': 'GitHub repository',
        },
      ],
    },
    footer: {
      style: 'light',
      links: [
        {
          title: 'Docs',
          items: [
            { label: 'Introduction', to: '/introduction' },
            { label: 'Quick Start', to: '/quick-start' },
            { label: 'Installation', to: '/installation' },
            { label: 'Theming', to: '/theming' },
          ],
        },
        {
          title: 'Components',
          items: [
            { label: 'Button', to: '/components/button' },
            { label: 'Card', to: '/components/card' },
            { label: 'TextField', to: '/components/text-field' },
            { label: 'All components', to: '/introduction' },
          ],
        },
        {
          title: 'More',
          items: [
            { label: 'CLI', to: '/cli' },
            { label: 'For AI Agents', to: '/llms' },
            { label: 'Live Demo', ...demoLink },
            { label: 'GitHub', href: 'https://github.com/rootnative/ui' },
          ],
        },
      ],
      copyright: `© ${new Date().getFullYear()} Root Native · MIT Licensed`,
    },
    prism: {
      additionalLanguages: ['bash'],
    },
  } satisfies Preset.ThemeConfig,
}

export default config
