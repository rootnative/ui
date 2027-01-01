import fs from 'fs'
import path from 'path'
import type { Config, Plugin } from '@docusaurus/types'
import base from './docusaurus.config'

// The docs of an old version line, served below the newest docs at
// `/ui/<line>/`. deploy-web.yml copies this file into a checkout of the branch
// `release/<line>` and builds there, so `./docusaurus.config` is the config of
// that branch. Use only options that each archived line has.
const line = process.env.ARCHIVED_LINE ?? ''
if (!/^\d+\.\d+\.x$/.test(line)) {
  throw new Error(
    `Set ARCHIVED_LINE to a version line such as 0.2.x. Its value is "${line}".`,
  )
}

const newestUrl = base.baseUrl
const baseUrl = `${newestUrl}${line}/`

// The base config writes its own `baseUrl` into these tags by hand. Without
// this change, an archived page loads the fonts and the icon of the newest
// site, and a file that the newest site renames breaks each old page.
const headTags = (base.headTags ?? []).map((tag) => {
  const href = tag.attributes?.href
  return {
    ...tag,
    attributes:
      typeof href === 'string' && href.startsWith(newestUrl)
        ? { ...tag.attributes, href: baseUrl + href.slice(newestUrl.length) }
        : tag.attributes,
    innerHTML: tag.innerHTML?.replaceAll(`url(${newestUrl}`, `url(${baseUrl}`),
  }
})

const presets = (base.presets ?? []).map((preset) => {
  if (!Array.isArray(preset) || preset[0] !== 'classic') return preset
  const options = preset[1] as { docs?: Record<string, unknown> }
  return [
    preset[0],
    {
      ...options,
      docs: {
        ...options.docs,
        editUrl: `https://github.com/rootnative/ui/edit/release/${line}/docs/`,
      },
    },
  ] as typeof preset
})

// The archive has no copy of the demo app. The home page and the navbar link
// to `demo/`, so this page sends the reader to the demo of the newest version.
function demoRedirect(): Plugin {
  return {
    name: 'archive-demo-redirect',
    async postBuild({ outDir }) {
      const demoUrl = `${newestUrl}demo/`
      const dir = path.join(outDir, 'demo')
      await fs.promises.mkdir(dir, { recursive: true })
      await fs.promises.writeFile(
        path.join(dir, 'index.html'),
        `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="robots" content="noindex" />
    <title>Root Native UI demo</title>
    <script>
      location.replace(${JSON.stringify(demoUrl)} + location.search + location.hash)
    </script>
  </head>
  <body>
    <a href="${demoUrl}">Open the demo of the newest version</a>
  </body>
</html>
`,
      )
    },
  }
}

const config: Config = {
  ...base,
  baseUrl,
  // A search engine must show the page of the newest version, not its old
  // copy. `noIndex` also stops the sitemap of the archive.
  noIndex: true,
  headTags,
  presets,
  plugins: [...(base.plugins ?? []), demoRedirect],
  themeConfig: {
    ...base.themeConfig,
    announcementBar: {
      id: `archived-${line}`,
      content: `These are the docs of the <code>${line}</code> versions. <a href="${newestUrl}">Read the docs of the newest version</a>.`,
      isCloseable: false,
    },
  },
}

export default config
