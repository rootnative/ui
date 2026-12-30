import { expectOk, request } from './request'
import type {
  ComponentRegistryEntry,
  RootNativeConfig,
  RegistryIndex,
  UtilsRegistry,
} from './types'

function buildBaseUrl(config: RootNativeConfig): string {
  return `${config.registryUrl}/${config.registryVersion}`
}

function fetchJSON<T>(url: string): Promise<T> {
  return request(url, (response) => expectOk(response).json() as Promise<T>)
}

export async function fetchRegistryIndex(
  config: RootNativeConfig,
): Promise<RegistryIndex> {
  const url = `${buildBaseUrl(config)}/registry/index.json`
  return fetchJSON<RegistryIndex>(url)
}

export async function fetchComponentEntry(
  config: RootNativeConfig,
  name: string,
): Promise<ComponentRegistryEntry> {
  const url = `${buildBaseUrl(config)}/registry/components/${name}.json`
  return fetchJSON<ComponentRegistryEntry>(url)
}

export async function fetchUtilsRegistry(
  config: RootNativeConfig,
): Promise<UtilsRegistry> {
  const url = `${buildBaseUrl(config)}/registry/utils.json`
  return fetchJSON<UtilsRegistry>(url)
}

export function registryFileUrl(
  config: RootNativeConfig,
  filePath: string,
): string {
  return `${buildBaseUrl(config)}/${filePath}`
}

export async function fetchFileContent(
  config: RootNativeConfig,
  filePath: string,
): Promise<string> {
  return request(registryFileUrl(config, filePath), (response) =>
    expectOk(response).text(),
  )
}
