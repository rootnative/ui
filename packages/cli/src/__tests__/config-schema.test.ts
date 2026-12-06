import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'fs-extra'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG } from '../lib/config'

/**
 * `init` writes a `$schema` URL into `rootnative.json`, and that URL was a 404
 * because no file served it. The docs site serves `docs/static/` at its base
 * URL, so this file is the schema behind the URL. A config key that the schema
 * doesn't list shows as an error in the editor of each user.
 */
const schemaPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../docs/static/schema.json',
)

async function readSchema() {
  return fs.readJSON(schemaPath)
}

describe('rootnative.json schema', () => {
  it('has the $id that init writes as $schema', async () => {
    const schema = await readSchema()

    expect(schema.$id).toBe(DEFAULT_CONFIG.$schema)
  })

  it('lists each key of the default config', async () => {
    const schema = await readSchema()

    expect(Object.keys(schema.properties).sort()).toEqual(
      Object.keys(DEFAULT_CONFIG).sort(),
    )
    expect(Object.keys(schema.properties.aliases.properties).sort()).toEqual(
      Object.keys(DEFAULT_CONFIG.aliases).sort(),
    )
  })

  it('gives each key of the default config its type', async () => {
    const schema = await readSchema()

    for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
      expect(typeof value, key).toBe(schema.properties[key].type)
    }
    for (const required of schema.required) {
      expect(DEFAULT_CONFIG).toHaveProperty(required)
    }
  })
})
