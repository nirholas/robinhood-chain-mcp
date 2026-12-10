# hood-mcp: MCP servers for Robinhood Chain

<!-- three.ws:badges -->
[![GitHub stars](https://img.shields.io/github/stars/nirholas/robinhood-chain-mcp?style=flat&logo=github)](https://github.com/nirholas/robinhood-chain-mcp/stargazers) [![Last commit](https://img.shields.io/github/last-commit/nirholas/robinhood-chain-mcp?style=flat)](https://github.com/nirholas/robinhood-chain-mcp/commits) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat)](https://github.com/nirholas/robinhood-chain-mcp/pulls) [![AI agent friendly](https://img.shields.io/badge/AI%20agents-AGENTS.md%20%2B%20llms.txt-6d5dfc?style=flat)](https://github.com/nirholas/robinhood-chain-mcp/blob/HEAD/AGENTS.md)
<!-- /three.ws:badges -->


**hood-mcp is an npm package of Model Context Protocol servers that lets AI agents read and trade on [Robinhood Chain](https://docs.robinhood.com/chain/) (mainnet chain ID 4663, testnet 46630).**

Two servers, one package: a **zero-config data server** (`hood-mcp`) any MCP client can add in one
line, and an **explicitly opt-in trading server** (`hood-mcp-trading`) for wallets that want to
act. Built on [`hoodchain`](https://nirholas.github.io/robinhood-chain-sdk/), the TypeScript SDK
for the chain. Requires Node `^22.20.0 || >=24.5.0`. Also listed in the official MCP Registry as
`io.github.nirholas/hood-mcp`.

Docs: **https://nirholas.github.io/robinhood-chain-mcp/**

## Why

The data server covers Stock Tokens, memecoins, launches and chain stats. The trading server
adds a guarded wallet surface with hard spend caps and a confirm gate, built to the standard
three.ws holds its agent tooling to.

## 60-second install

### Claude Code

```bash
claude mcp add hood-mcp -- npx -y hood-mcp
```

### Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "hood-mcp": {
      "command": "npx",
      "args": ["-y", "hood-mcp"]
    }
  }
}
```

### Cursor

Add to `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "hood-mcp": {
      "command": "npx",
      "args": ["-y", "hood-mcp"]
    }
  }
}
```

### Any stdio MCP client

```bash
npx -y hood-mcp
```

No API key, no wallet, no config. It talks to the public Robinhood Chain RPC and starts
answering tool calls immediately.

## Two servers

### 1. `hood-mcp`: data server (zero-config, read-only)

stdio by default; pass `--http` (or `HOOD_MCP_TRANSPORT=http`) for Streamable HTTP on
`HOOD_MCP_PORT` (default `8730`), serving `POST /mcp` and `GET /health`.

| Tool | What it does |
|---|---|
| `get_chain_stats` | Latest block, gas price, TVL, network totals. |
| `list_stock_tokens` | The 95-token Stock Token registry (ticker, name, contract, feed). |
| `get_stock_quote` | Chainlink price + Uniswap DEX price + premium/discount + share price for a ticker. |
| `get_portfolio` | Multiplier-correct Stock Token portfolio + USDG balance for any address. |
| `get_coin` | Price/volume/liquidity/holders for any token by address (memecoin or Stock Token). |
| `list_trending_coins` | The chain's trending pools right now. |
| `get_recent_launches` | Recent NOXA + The Odyssey launches, scanned from on-chain logs. |
| `watch_launches` | Watch live for new launches for up to 120s. |
| `search_token` | Find a token by ticker, name, or address. |

```bash
HOOD_MCP_NETWORK=mainnet   # or testnet, default mainnet
ALCHEMY_KEY=                # optional: private RPC instead of public
```

### 2. `hood-mcp-trading`: wallet server (explicitly opt-in)

Separate binary of the same npm package (there is no `hood-mcp-trading` package, so launch it
with `npx -y -p hood-mcp hood-mcp-trading`). It is stdio only and refuses to start unless
**both** are set:

```bash
HOOD_MCP_ENABLE_TRADING=1
ROBINHOOD_CHAIN_PRIVATE_KEY=0x...
```

```json
{
  "mcpServers": {
    "hood-mcp-trading": {
      "command": "npx",
      "args": ["-y", "-p", "hood-mcp", "hood-mcp-trading"],
      "env": {
        "HOOD_MCP_ENABLE_TRADING": "1",
        "ROBINHOOD_CHAIN_PRIVATE_KEY": "0xYOUR_KEY"
      }
    }
  }
}
```

| Tool | What it does |
|---|---|
| `get_my_portfolio` | This wallet's ETH, USDG, and Stock Token positions. Read-only. |
| `get_swap_quote` | Quote a Uniswap swap without signing. Read-only. |
| `execute_swap` | **Guarded.** Preview → `confirm: true` → broadcast. Spend-capped. |
| `transfer_usdg` | **Guarded.** Preview → `confirm: true` → broadcast. Spend-capped. |

See [**Safety model**](docs/safety.html) for the full guard design. Summary:

1. **Kill switch**: the server process itself refuses to start without `HOOD_MCP_ENABLE_TRADING=1`.
2. **Eligibility gate**: buying a tokenized Stock Token requires `HOOD_MCP_ACKNOWLEDGE_ELIGIBILITY=1`
   (Stock Tokens are barred to US/Canada/UK/Switzerland persons, see below).
3. **Spend caps**: every mutating call is valued in USD and checked against
   `HOOD_MCP_MAX_SPEND_USDG` (per-call) and `HOOD_MCP_MAX_SESSION_USDG` (per-session,
   in-memory, resets on restart) *before* anything is signed.
4. **Confirm gate**: a call to `execute_swap` / `transfer_usdg` without `confirm: true`
   returns a simulation (recipient, amount, token, min-received) and signs nothing. Only a
   call with `confirm: true` broadcasts. The server keeps no record of the preview, so repeat
   the exact arguments you reviewed.

```bash
HOOD_MCP_MAX_SPEND_USDG=25        # default 25, per single call
HOOD_MCP_MAX_SESSION_USDG=100     # default 100, cumulative for the process lifetime
HOOD_MCP_ACKNOWLEDGE_ELIGIBILITY=0  # set to 1 ONLY if eligible to hold Stock Tokens
```

**Stock Tokens are tokenized debt securities** (issuer: Robinhood Assets (Jersey) Ltd) and may
not be offered, sold, or delivered to US persons (additional limits: Canada, UK, Switzerland).
The restriction is legal/front-end enforced, not contract-level: `execute_swap` throws unless
the operator has explicitly acknowledged eligibility. Memecoins are unrestricted.

## Environment reference

See [`.env.example`](.env.example) for the full annotated list. Nothing is required for the
data server; the trading server requires the two kill-switch variables above.

## x402 monetization (seam, not active)

The HTTP transport has a documented seam (`src/x402-seam.ts`) to paywall future metered tools
(deep history, firehose) via the optional [`hood402`](https://github.com/nirholas/robinhood-chain-x402) USDG-on-Robinhood-Chain
x402 rail (npm `hood402`). The list of paid tools (`PAID_TOOLS`) is empty, so every tool this
package ships today stays free regardless.

## Development

```bash
npm install
npm run build        # tsup → dist/
npm run dev:data      # tsx src/data-server.ts (stdio)
npm run dev:trading   # tsx src/trading-server.ts (stdio, needs env)
npm test              # hermetic: schema + guard tests (real network reads, no wallet funds)
npm run test:live      # live: every data tool against real mainnet 4663 data
npm run test:swap       # live, gated: a REAL testnet swap through execute_swap (needs a
                        # faucet-funded ROBINHOOD_CHAIN_PRIVATE_KEY, see the test file)
```

Depends on `hoodchain` from npm; for local development against an unpublished SDK checkout:
`npm i ../robinhood-chain-sdk`.

## Registry listing

`server.json` in this repo is published to the official
[MCP Registry](https://registry.modelcontextprotocol.io/) as `io.github.nirholas/hood-mcp`
(npm package `hood-mcp`). Its schema is the
[2025-12-11 server schema](https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json).

## FAQ

### What is hood-mcp?

An npm package that ships two Model Context Protocol servers for Robinhood Chain. `hood-mcp` is
a read-only data server with 9 tools. `hood-mcp-trading` is a wallet server with 4 tools, 2 of
which move funds.

### Which chain does it talk to, and how do I switch to testnet?

Robinhood Chain mainnet (chain ID 4663) by default. Set `HOOD_MCP_NETWORK=testnet` for the
testnet (chain ID 46630). Set `ALCHEMY_KEY` to use an Alchemy RPC instead of the public one.

### Do I need an API key or a wallet?

Not for the data server. It reads public data and starts answering tool calls immediately.
Only `hood-mcp-trading` needs a wallet key (`ROBINHOOD_CHAIN_PRIVATE_KEY`).

### How do I run the data server over HTTP instead of stdio?

Pass `--http` or set `HOOD_MCP_TRANSPORT=http`. It serves Streamable HTTP on `HOOD_MCP_PORT`
(default `8730`) with `POST /mcp` and `GET /health`. The trading server is stdio only.

### How do I start the trading server?

Run `npx -y -p hood-mcp hood-mcp-trading` with `HOOD_MCP_ENABLE_TRADING=1` and
`ROBINHOOD_CHAIN_PRIVATE_KEY` set. Without the flag it exits with "Trading is disabled".

### What stops an agent from spending too much?

Every `execute_swap` and `transfer_usdg` call is valued in USD and checked before signing
against `HOOD_MCP_MAX_SPEND_USDG` (default 25 per call) and `HOOD_MCP_MAX_SESSION_USDG`
(default 100 per process lifetime, kept in memory and reset on restart). On mainnet, a swap
whose input has no USDG price route is rejected.

### Does a swap broadcast on the first call?

No. Without `confirm: true`, `execute_swap` and `transfer_usdg` return a simulation and sign
nothing. A call with `confirm: true` broadcasts. The server is stateless between calls, so
the confirm call is not checked against an earlier preview.

### Why does a swap into a Stock Token fail?

On mainnet, `execute_swap` returns an error when the output token is a Stock Token and
`HOOD_MCP_ACKNOWLEDGE_ELIGIBILITY` is not set to `1`. Selling a Stock Token and trading other
tokens are not gated by it.

### Is it published in an MCP registry?

Yes. It is in the official MCP Registry as `io.github.nirholas/hood-mcp`.

## License

All rights reserved. See [LICENSE](LICENSE).

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=nirholas/robinhood-chain-mcp&type=Date)](https://www.star-history.com/#nirholas/robinhood-chain-mcp&Date)

<!-- three.ws:growth -->
## Support the project

If robinhood-chain-mcp saves you time, **[star it on GitHub](https://github.com/nirholas/robinhood-chain-mcp)**. Stars are how other developers and AI agents find the repositories worth trusting, and they cost you one click.

Know someone who would use it? [Post on X](https://twitter.com/intent/tweet?text=robinhood-chain-mcp%3A%20Model%20Context%20Protocol%20servers%20for%20Robinhood%20Chain%3A%20zero-config%20read-only%20data%20server%20plus%20an&url=https%3A%2F%2Fgithub.com%2Fnirholas%2Frobinhood-chain-mcp) · [Share on Bluesky](https://bsky.app/intent/compose?text=robinhood-chain-mcp%3A%20Model%20Context%20Protocol%20servers%20for%20Robinhood%20Chain%3A%20zero-config%20read-only%20data%20server%20plus%20an%20https%3A%2F%2Fgithub.com%2Fnirholas%2Frobinhood-chain-mcp) · [Share on LinkedIn](https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Frobinhood-chain-mcp) · [Submit to Hacker News](https://news.ycombinator.com/submitlink?u=https%3A%2F%2Fgithub.com%2Fnirholas%2Frobinhood-chain-mcp&t=robinhood-chain-mcp%3A%20Model%20Context%20Protocol%20servers%20for%20Robinhood%20Chain%3A%20zero-config%20read-only%20data%20server%20plus%20an) · [Share on Reddit](https://www.reddit.com/submit?url=https%3A%2F%2Fgithub.com%2Fnirholas%2Frobinhood-chain-mcp&title=robinhood-chain-mcp%3A%20Model%20Context%20Protocol%20servers%20for%20Robinhood%20Chain%3A%20zero-config%20read-only%20data%20server%20plus%20an)

## Built for AI agents too

Coding agents and LLM tooling can read this repo directly: [AGENTS.md](./AGENTS.md), [llms.txt](./llms.txt), [llms-full.txt](./llms-full.txt). Point an agent at `https://github.com/nirholas/robinhood-chain-mcp` and it has the context it needs.

## More from the same author

- [All repositories by nirholas](https://github.com/nirholas/nirholas#readme): the full catalog, grouped by topic
- [three.ws](https://three.ws): the platform for 3D AI agents with Solana wallets, a skill marketplace and x402 payments
- Questions or ideas: [open an issue](https://github.com/nirholas/robinhood-chain-mcp/issues) or [start a discussion](https://github.com/nirholas/robinhood-chain-mcp/discussions)

## Contributors

[![Contributors](https://contrib.rocks/image?repo=nirholas/robinhood-chain-mcp)](https://github.com/nirholas/robinhood-chain-mcp/graphs/contributors)

<!-- /three.ws:growth -->

<!-- nirholas:watermark -->

---

<p align="center">
  Built by <a href="https://github.com/nirholas"><b>nirholas</b></a> · <a href="https://x.com/nichxbt">@nichxbt</a> · <a href="https://github.com/nirholas">github.com/nirholas</a>
</p>

<!-- /nirholas:watermark -->
