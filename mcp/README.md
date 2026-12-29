# MCP server

A small public server that lets AI apps ask about me: my background, my projects and the full case studies. It's read-only and needs no account.

**Address:** `https://mcp.firasridene.tech/mcp`

| Tool | What it returns |
|---|---|
| `get_profile` | Background, experience, skills, education, contact |
| `search_projects` | Projects matching key words or a type, or all of them |
| `get_project` | One project in detail, with its case study |

It has no database. It reads the same `data/*.json` files as the website, so a project published on the site shows up here about 15 minutes later at most.

## Connect

```bash
claude mcp add --transport http firas-ridene https://mcp.firasridene.tech/mcp
```

In other apps, add the address as a custom connector.

## Work on it

```bash
npm install
npm test                                              # the code in src/
npm test -- https://mcp.firasridene.tech/mcp          # the live server
npm run deploy                                        # needs access to the Cloudflare account
```

Changing a project doesn't need a deploy. Only changes in `src/` do.
