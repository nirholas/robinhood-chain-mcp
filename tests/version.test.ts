/**
 * The version an MCP client sees in the `initialize` handshake comes from
 * src/version.ts. It must track the version published to npm and listed in the
 * MCP Registry, or clients and registries disagree about what is running.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SERVER_NAME, SERVER_VERSION } from '../src/version.js'

const readJson = (rel: string) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'))

describe('server version', () => {
  const pkg = readJson('../package.json')
  const serverJson = readJson('../server.json')

  it('SERVER_VERSION equals the package.json version', () => {
    expect(SERVER_VERSION).toBe(pkg.version)
  })

  it('server.json carries the same version for the package and the listing', () => {
    expect(serverJson.version).toBe(pkg.version)
    expect(serverJson.packages[0].version).toBe(pkg.version)
  })

  it('SERVER_NAME equals the npm package name', () => {
    expect(SERVER_NAME).toBe(pkg.name)
  })
})
