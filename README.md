# firasridene.tech

The portfolio of **Firas Ridene**, AI engineer in Tunis: AI products, voice agents, multi-agent systems and automation.

**Live: [firasridene.tech](https://firasridene.tech)**

## How it's built

Plain HTML, CSS and JavaScript on GitHub Pages, with no framework.

- **Content is data.** Projects, experience and case studies live in `data/*.json` and are edited from a small admin page.
- **Prerendered.** `scripts/prerender.js` writes the content into static HTML, so the page reads the same with or without JavaScript. A GitHub Action runs it when the data changes.
- **Built to be found.** The same script generates the case-study pages, structured data, `sitemap.xml` and [`llms.txt`](https://firasridene.tech/llms.txt).

## Run it locally

```bash
node scripts/prerender.js
python -m http.server 8000
```
