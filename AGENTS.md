# AGENTS.md

Operating notes for AI coding agents (Claude Code, Codex, Cursor, Copilot and others) working in this repository. Everything here is derived from the files actually in the tree, so trust it over guesses, and update it when the facts change.

## What this repository is

hood-mcp is an npm package of two Model Context Protocol servers for Robinhood Chain (mainnet chain ID 4663, testnet 46630): `hood-mcp`, a read-only data server with 9 tools, and `hood-mcp-trading`, an opt-in wallet server with 4 tools, USD spend caps and a confirm gate. Both are built on the `hoodchain` SDK and `@modelcontextprotocol/sdk`.

- Homepage: https://nirholas.github.io/robinhood-chain-mcp/
- Source: https://github.com/nirholas/robinhood-chain-mcp
- npm: `hood-mcp` (two bins: `hood-mcp` and `hood-mcp-trading`). There is no separate `hood-mcp-trading` package; launch it with `npx -y -p hood-mcp hood-mcp-trading`.
- Registry: `io.github.nirholas/hood-mcp` in the official MCP Registry (`server.json`)
- Language: TypeScript, Node `^22.20.0 || >=24.5.0`
- License: proprietary, all rights reserved (see the LICENSE file)

## Repository layout

- `src/data-server.ts`: data server entry. stdio by default, `--http` or `HOOD_MCP_TRANSPORT=http` for Streamable HTTP (`POST /mcp`, `GET /health`, port `HOOD_MCP_PORT`, default 8730).
- `src/trading-server.ts`: trading server entry, stdio only, refuses to start unless `HOOD_MCP_ENABLE_TRADING=1`.
- `src/register-data.ts`: the 9 data tools. `src/register-trading.ts`: the 4 trading tools and their guards.
- `src/shared/`: `client.ts` (network and RPC selection), `trading-env.ts` (caps and `SpendLedger`), `format.ts`, `upstreams.ts`, `is-main.ts`.
- `src/x402-seam.ts`: optional paywall seam for the HTTP transport. `PAID_TOOLS` is empty, so nothing is paid today.
- `src/version.ts`: `SERVER_NAME` and `SERVER_VERSION`. `tests/version.test.ts` fails if they drift from `package.json` or `server.json`.
- `tests/`: `schema.test.ts`, `trading-guards.test.ts`, `version.test.ts` (the `npm test` set) and two `*.live.test.ts` files that need the real network.
- `docs/`: GitHub Pages site. `docs/tools.html` is generated, do not hand-edit it; run `npm run docs:tools`.
- `plugins/hood-mcp/`: Claude Code plugin that wraps the same package.
- `server.json`: MCP Registry manifest. Its `version` fields must equal `package.json`.

## Setup

```bash
npm install
```

## Commands

| Task | Command |
|---|---|
| build | `npm run build` |
| test (schema, guards, version) | `npm test` |
| typecheck | `npm run typecheck` |
| run data server from source | `npm run dev:data` |
| run trading server from source | `npm run dev:trading` (needs `HOOD_MCP_ENABLE_TRADING=1` and `ROBINHOOD_CHAIN_PRIVATE_KEY`) |
| live data tests | `npm run test:live` |
| live testnet swap (needs a funded key) | `npm run test:swap` |
| regenerate `docs/tools.html` | `npm run docs:tools` |

Run `npm test` and `npm run typecheck` before you consider a change finished. If a command fails on code you did not touch, say so in your report instead of silently skipping it.

## Conventions

- Never loosen the spend caps, the kill switch or the confirm gate in `src/register-trading.ts` to make a test pass. Add a test in `tests/trading-guards.test.ts` for any guard you change.
- When you bump the package version, update `src/version.ts` and both version fields in `server.json` in the same commit.
- TypeScript runs in strict mode; do not loosen `tsconfig.json` to make an error go away.
- `.env` files are gitignored; never commit credentials, and read configuration from environment variables (`.env.example` lists them).
- Keep `README.md` accurate: if a change alters behaviour, commands or configuration, update the docs in the same commit.
- Do not leave TODO comments, stub functions, placeholder data or commented-out code behind. Finish what you start or leave it out.
- Small, focused commits with a subject line that describes the change, not the act of committing.

## Where to raise things

- Bugs and feature requests: https://github.com/nirholas/robinhood-chain-mcp/issues
- Questions and ideas: https://github.com/nirholas/robinhood-chain-mcp/discussions
- Security issues: report privately at https://github.com/nirholas/robinhood-chain-mcp/security/advisories/new, never in a public issue.
