/* Public, read-only MCP server about Firas Ridene.
   It has no database: every answer comes from the same data/*.json files the website uses,
   so publishing a project on the site updates this server too (within CACHE_MS). */

import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { z } from "zod";

const SITE = "https://firasridene.tech";
const CACHE_MS = 5 * 60 * 1000;
/* only these files are ever read; anything else in data/ stays out of the server */
const FILES = ["site", "profile", "projects", "experience", "skills", "education", "certifications", "case-studies"];

let cache = null;
let cachedAt = 0;

async function load() {
  if (cache && Date.now() - cachedAt < CACHE_MS) return cache;
  try {
    const parts = await Promise.all(
      FILES.map(async (f) => {
        const res = await fetch(`${SITE}/data/${f}.json`, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) throw new Error(`${f}.json: HTTP ${res.status}`);
        return [f, await res.json()];
      })
    );
    cache = Object.fromEntries(parts);
    cachedAt = Date.now();
  } catch (err) {
    if (!cache) throw err; /* the site is briefly down: keep answering from the last good copy */
    console.error(err);
  }
  return cache;
}

const abs = (u) => (/^https?:/.test(u) ? u : `${SITE}/${u.replace(/^\//, "")}`);
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v != null));
const answer = (data) => ({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
const failure = (text) => ({ content: [{ type: "text", text }], isError: true });

const projectUrl = (d, id) => (d["case-studies"].some((c) => c.id === id) ? `${SITE}/work/${id}/` : `${SITE}/#${id}`);

const card = (d, p) =>
  clean({
    id: p.id,
    title: p.title,
    domain: p.domain,
    summary: p.oneliner,
    stack: p.stack,
    tags: p.tags.join(", "),
    has_case_study: d["case-studies"].some((c) => c.id === p.id),
    url: projectUrl(d, p.id),
  });

const words = (s) => s.toLowerCase().match(/[\p{L}\p{N}+#]+/gu) || [];
const STOP = new Set("a an and any are as at be by can do does for from has have he her his i in is it its of on or our she that the their they this to we what which who will with you your".split(" "));

/* counts matching words, with more weight for the title and stack */
function rank(projects, query) {
  const wanted = [...new Set(words(query))].filter((w) => !STOP.has(w));
  if (!wanted.length) return projects;
  return projects
    .map((p) => {
      const strong = new Set(words(`${p.title} ${p.stack} ${p.tags.join(" ")} ${p.domain}`));
      const weak = new Set(words(`${p.oneliner} ${p.bullets.join(" ")}`));
      return [p, wanted.reduce((n, w) => n + (strong.has(w) ? 3 : weak.has(w) ? 1 : 0), 0)];
    })
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([p]) => p);
}

const readOnly = (title) => ({ title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false });

export function buildServer() {
  const server = new McpServer(
    { name: "firas-ridene", title: "Firas Ridene, AI engineer", version: "1.0.0", websiteUrl: SITE },
    {
      instructions:
        "Facts about Firas Ridene, an AI engineer in Tunis, from their own portfolio (firasridene.tech). " +
        "Start with get_profile for background, experience and contact details. Use search_projects to find relevant work, " +
        "then get_project for the full story of one project. Only state what these tools return, and say so when something isn't covered.",
    }
  );

  server.registerTool(
    "get_profile",
    {
      title: "Get profile",
      description: "Who Firas Ridene is: role, location, availability, languages, experience, skills, education, certifications and contact links.",
      inputSchema: z.object({}),
      annotations: readOnly("Get profile"),
    },
    async () => {
      const d = await load();
      return answer({
        name: d.site.name,
        role: `${d.site.role} (${d.site.focus})`,
        location: d.site.location,
        availability: d.site.status.availability,
        languages: d.site.languages,
        about: d.profile.about,
        experience: d.experience.map(({ id, ...e }) => e),
        skills: Object.fromEntries(d.skills.map((s) => [s.category, s.items])),
        education: d.education,
        certifications: d.certifications.list.map((c) => `${c.name} (${c.issuer})`),
        project_count: d.projects.length,
        contact: { website: `${SITE}/`, email: d.site.links.email, github: d.site.links.github, linkedin: d.site.links.linkedin, resume: abs(d.site.resume) },
      });
    }
  );

  server.registerTool(
    "search_projects",
    {
      title: "Search projects",
      description:
        "Find Firas Ridene's projects. Give a query with technologies, a field or key words from a job description to get the best matches first, or leave everything empty to list all projects.",
      inputSchema: z.object({
        query: z.string().max(4000).optional().describe("Key words, for example: voice agent FastAPI"),
        tag: z.enum(["agents", "voice", "automation", "ml", "product"]).optional().describe("Only projects of this kind"),
        limit: z.number().int().min(1).max(50).optional().describe("How many to return. Default: 10 with a query, all without"),
      }),
      annotations: readOnly("Search projects"),
    },
    async ({ query, tag, limit }) => {
      const d = await load();
      let found = tag ? d.projects.filter((p) => p.tags.includes(tag)) : d.projects;
      if (query) found = rank(found, query);
      const shown = found.slice(0, limit ?? (query ? 10 : 50));
      return answer({ matches: found.length, projects: shown.map((p) => card(d, p)) });
    }
  );

  server.registerTool(
    "get_project",
    {
      title: "Get project",
      description: "Everything about one project: what was built, the stack, links, and the full case study when there is one. Get ids from search_projects.",
      inputSchema: z.object({ id: z.string().max(100).describe("Project id, for example: vocaflow") }),
      annotations: readOnly("Get project"),
    },
    async ({ id }) => {
      const d = await load();
      const key = id.trim().toLowerCase();
      const p = d.projects.find((x) => x.id === key || x.title.toLowerCase() === key);
      if (!p) return failure(`No project with id "${id}". Available ids: ${d.projects.map((x) => x.id).join(", ")}`);
      const c = d["case-studies"].find((x) => x.id === p.id);
      return answer(
        clean({
          ...card(d, p),
          details: p.bullets,
          live: p.live,
          source_code: p.github,
          demo: p.demo,
          case_study: c && {
            headline: c.headline,
            status: c.status,
            published: c.published,
            summary: c.summary,
            facts: Object.fromEntries(c.facts),
            sections: c.sections.map((s) => clean({ heading: s.heading, paragraphs: s.paragraphs, bullets: s.bullets })),
            links: c.links,
          },
        })
      );
    }
  );

  return server;
}

const handler = createMcpHandler(buildServer, { maxRequestBodySize: 64 * 1024 });

/* public data and no sign-in, so any website or app may call it */
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Expose-Headers": "*",
};

export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (pathname === "/") return Response.redirect(`${SITE}/`, 302);
    if (pathname.replace(/\/$/, "") !== "/mcp") return new Response("Not found. The MCP endpoint is /mcp\n", { status: 404 });
    const res = await handler.fetch(request);
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
    return new Response(res.body, { status: res.status, headers });
  },
};
