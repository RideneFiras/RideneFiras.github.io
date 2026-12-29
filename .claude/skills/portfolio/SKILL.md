---
name: portfolio
description: Read from or add to Firas Ridene's portfolio (firasridene.tech). Use when asked to add or update a project, case study, picture or detail on the portfolio, "push this to my portfolio", or when a task needs facts about Firas (background, experience, projects), such as a job application, a bio or a proposal.
---

# Firas Ridene's portfolio

Two uses: **reading** facts about Firas, and **adding** work to the site.

## Reading

- Everything as text: https://firasridene.tech/llms.txt
- One project in full: `https://firasridene.tech/work/<id>/`, or its entry in `data/case-studies.json`
- If the `firas-ridene` MCP server is connected, use its tools instead.

Only state what's there. Don't round numbers up, guess dates or add skills.

## Adding or updating

### 1. Get the repo

The repo is `RideneFiras/RideneFiras.github.io`. If you aren't in it, check `local.md` next to this file for its path on this computer, or clone it. Then:

```bash
git status
git pull --ff-only
```

Untracked files there belong to Firas. Never add, move or delete them. If tracked files already have changes you didn't make, another session may be working: ask first.

### 2. Learn the project from its source

Read the code, README and commits, not only what you remember. Check every technology in the stack is really used. Ask Firas when something can't be found out: whether it was a team project, for a client, or how it ended.

### 3. Edit the data, never the generated files

`index.html` (between `PRERENDER` markers), `llms.txt`, `sitemap.xml` and `work/` are written by a script.

**`data/projects.json`**, one entry per project:

| Field | Rule |
|---|---|
| `id` | lowercase-with-dashes, never changed later (it's the page address) |
| `title`, `domain` | domain is one to three words, parts separated by ` · ` |
| `tags` | from `agents`, `voice`, `automation`, `ml`, `product` only |
| `oneliner` | one or two sentences: what it does, for whom |
| `bullets` | three, each starting with a past-tense verb (Built, Connected, Moved) |
| `stack` | one comma-separated string, 4 to 10 items |
| `github`, `demo` | a link, or `""`. Never link a private repo or a dead demo |
| `live`, `teaser` | optional links |
| `image` | optional: `{src, alt, w, h}` |

**Order matters.** VocaFlow stays first. Projects with a picture come before those without, best-looking ones at the top. The first two cards are wide.

**`data/case-studies.json`** is optional, for projects with a story worth telling. `id` must match the project. Copy the shape of an existing entry: `title`, `titleTag`, `headline` (no full stop, the page adds it), `description` (under 160 characters), `published` (the date it goes live, `YYYY-MM-DD`), `status`, `summary`, `facts`, `sections` (`heading`, `paragraphs`, `bullets`, `images`), `links`. Aim for 250 to 650 words.

**Pictures** are WebP:
- Card: `assets/work/<id>.webp`, 1200x750, under 70 KB, readable when small.
- Case study: `assets/work/cs/<id>-<what>.webp`, with real `w` and `h`, plus `alt` and `caption`.
- Look at each one before using it. No emails, phone numbers, keys, real customers' data, other people's names or browser bars.

### 4. Write like Firas

- First person, plain words, short sentences. Say what was built and why that choice was made.
- Include what went wrong and what's left. That's what makes it believable.
- Plain headings ("What broke on the first night"), no slogans.
- No em dashes, no "seamless", "leverage", "robust", "cutting-edge", no "not just X, but Y".
- Credit teammates, and say which part was Firas's.

### 5. Privacy

Private repos and client work: ask Firas before adding them, and describe them without the client's name, people, addresses or screenshots unless Firas agreed to each.

### 6. Build and check

```bash
node scripts/prerender.js
node .claude/skills/portfolio/check.mjs
python -m http.server 8000
```

Look at the homepage and the new page, at desktop and phone width (390 px). Nothing should overflow or be missing.

### 7. Publish

Show Firas the result and wait for a yes. Then commit only your own files by name (never `git add -A` or `git add .`), push to `main`, and open the live page to confirm. It takes a minute or two. A GitHub Action may add a commit, so pull before the next change.

The public MCP server (`mcp/`, at https://mcp.firasridene.tech/mcp) reads the same data and updates by itself.

## Don't, unless Firas asks

- Change the design, layout or homepage text
- Touch the resume PDF
- Delete projects or reorder them beyond the rule above
