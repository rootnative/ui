import Link from '@docusaurus/Link'
import { useColorMode } from '@docusaurus/theme-common'
import useDocusaurusContext from '@docusaurus/useDocusaurusContext'
import CodeBlock from '@theme/CodeBlock'
import { useMemo, useState } from 'react'
import {
  buildSnackUrls,
  type SnackPlatform,
  type SnackVersions,
} from './snackUrls'

function useSnackVersions(): SnackVersions {
  const { siteConfig } = useDocusaurusContext()
  const versions = siteConfig.customFields?.snackVersions as
    | SnackVersions
    | undefined

  if (!versions) {
    throw new Error(
      'customFields.snackVersions is missing from docusaurus.config.ts — ' +
        'Snack previews cannot resolve @rootnative packages without it.',
    )
  }
  return versions
}

interface SnackExampleProps {
  code: string
  name?: string
  description?: string
  dependencies?: string
  platform?: SnackPlatform
  sdkVersion?: string
  height?: number
}

export default function SnackExample({
  code,
  name = 'Root Native UI Example',
  description,
  dependencies,
  platform,
  sdkVersion,
  height = 500,
}: SnackExampleProps) {
  const [showPreview, setShowPreview] = useState(false)
  const { colorMode } = useColorMode()
  const versions = useSnackVersions()
  const theme = colorMode === 'dark' ? 'dark' : 'light'

  const { source, openUrl, embedUrl } = useMemo(
    () =>
      buildSnackUrls({
        code,
        name,
        description,
        dependencies,
        platform,
        sdkVersion,
        theme,
        versions,
      }),
    [
      code,
      name,
      description,
      dependencies,
      platform,
      sdkVersion,
      theme,
      versions,
    ],
  )

  return (
    <div className="snack-example">
      <div className="snack-example__actions">
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="snack-example__button"
          aria-expanded={showPreview}
        >
          {showPreview ? 'Hide preview' : 'Run preview'}
        </button>
        <Link
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="snack-example__link"
        >
          Open on Snack ↗
        </Link>
      </div>
      {showPreview ? (
        <iframe
          src={embedUrl}
          title={name}
          loading="lazy"
          className="snack-example__iframe"
          style={{ height }}
          allow="accelerometer; camera; encrypted-media; geolocation; gyroscope; microphone"
        />
      ) : (
        <CodeBlock language="tsx">{source}</CodeBlock>
      )}
    </div>
  )
}
