/* Pure HTML-string builders used by scripts/prerender.js to write the static pages.
   No DOM access here — every function takes data in, returns an HTML string out. */

(function (root) {
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const EXT = 'target="_blank" rel="noopener"';

  const ICONS = {
    "python": "python", "fastapi": "fastapi", "react": "react", "next.js": "nextdotjs",
    "typescript": "typescript", "postgresql": "postgresql", "pgvector": "postgresql",
    "supabase": "supabase", "twilio": "twilio", "stripe": "stripe", "redis": "redis",
    "docker": "docker", "langchain": "langchain", "anthropic claude": "anthropic",
    "claude code": "claude", "gemini": "googlegemini", "n8n": "n8n", "notion": "notion",
    "notion mcp": "notion", "github": "github", "git/github": "github", "github cli": "github",
    "github actions": "githubactions", "github models (gpt-4o-mini)": "github",
    "elasticsearch": "elasticsearch", "kibana": "kibana", "tensorflow": "tensorflow",
    "pytorch": "pytorch", "scikit-learn": "scikitlearn", "mlflow": "mlflow",
    "opencv": "opencv", "tailwindcss": "tailwindcss", "telegram": "telegram",
    "railway": "railway", "vercel": "vercel", "gradio": "gradio", "odoo": "odoo",
    "java (spring boot)": "spring", "js (node.js)": "nodedotjs", "pandas": "pandas",
    "make": "make", "google maps api": "googlemaps", "render": "render",
  };

  const icon = (slug) =>
    `<i class="tico" style="--i:url('/assets/icons/${slug}.svg')" aria-hidden="true"></i>`;

  function chips(stack) {
    const items = stack.split(",").map((s) => s.trim()).filter(Boolean);
    return `<div class="stack-chips">${items
      .map((name) => {
        const slug = ICONS[name.toLowerCase()];
        return `<span class="chip">${slug ? icon(slug) : ""}${esc(name)}</span>`;
      })
      .join("")}</div>`;
  }

  const linksHTML = (p, hasCase) => {
    const l = [
      hasCase && `<a href="/work/${esc(p.id)}/">case study →</a>`,
      p.live && `<a href="${esc(p.live)}" ${EXT}>live ↗</a>`,
      p.demo && `<a href="${esc(p.demo)}" ${EXT}>demo ↗</a>`,
      p.teaser && `<a href="${esc(p.teaser)}" ${EXT}>teaser ↗</a>`,
      p.github && `<a href="${esc(p.github)}" ${EXT}>source ↗</a>`,
    ].filter(Boolean);
    return l.length ? `<div class="links">${l.join("")}</div>` : "";
  };

  const detailHTML = (p) =>
    `<ul class="points">${p.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>${chips(p.stack)}`;

  /* projects with "featured": true: a picture, one line, and the details on demand */
  function featuredHTML(projects, caseIds = []) {
    return projects
      .filter((p) => p.featured)
      .map(
        (p) => `
    <article class="feat" id="${esc(p.id)}">
      <img src="${esc(p.image.src)}" alt="${esc(p.image.alt)}" width="${p.image.w}" height="${p.image.h}" loading="lazy" decoding="async">
      <h3>${esc(p.title)}</h3>
      <p class="desc">${esc(p.oneliner)}</p>
      ${linksHTML(p, caseIds.includes(p.id))}
      <details><summary>How it's built</summary>${detailHTML(p)}</details>
    </article>`
      )
      .join("");
  }

  /* every other project: one row each, opens in place.
     caseIds: ids of projects that have a generated /work/<id>/ case-study page */
  function moreHTML(projects, caseIds = []) {
    return projects
      .filter((p) => !p.featured)
      .map(
        (p) => `
    <details class="row" id="${esc(p.id)}">
      <summary><h3>${esc(p.title)}</h3><span class="desc">${esc(p.oneliner)}</span></summary>
      <div class="row-body">${detailHTML(p)}${linksHTML(p, caseIds.includes(p.id))}</div>
    </details>`
      )
      .join("");
  }

  function expListHTML(xp) {
    return xp
      .map(
        (e) => `
    <div class="xp">
      <div class="when">${esc(e.dateRange)}</div>
      <h3>${esc(e.title)}</h3>
      <p class="org">${esc(e.org)}</p>
      <ul>${e.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
      ${chips(e.stack)}
    </div>`
      )
      .join("");
  }

  function skillsHTML(skills) {
    return skills
      .map((s) => `<div class="skill-cell"><b>${esc(s.category)}</b><span>${esc(s.items)}</span></div>`)
      .join("");
  }

  function aboutTextHTML(profile, site, education) {
    const edu = education.map((e) => `${e.degree}, ${e.institution} (${e.dateRange})`).join(" · ");
    return (
      profile.about.map((p) => `<p>${esc(p)}</p>`).join("") +
      `<div class="about-facts">
      <div><span class="k">education</span> · ${esc(edu)}</div>
      <div><span class="k">languages</span> · ${site.languages.map(esc).join(" · ")}</div>
      <div><span class="k">community</span> · Scout Leader, Tunisian Scouts · Member, JCI Kelibia</div>
    </div>`
    );
  }

  function certsHTML(certs) {
    return `<summary>${certs.total} certifications · show all</summary>
    <ul>${certs.list.map((c) => `<li><b>${esc(c.name)}</b> · ${esc(c.issuer)}</li>`).join("")}</ul>`;
  }

  const Render = {
    esc, EXT, ICONS, icon, chips, featuredHTML, moreHTML,
    expListHTML, skillsHTML, aboutTextHTML, certsHTML,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Render;
  } else {
    root.Render = Render;
  }
})(typeof window !== "undefined" ? window : globalThis);
