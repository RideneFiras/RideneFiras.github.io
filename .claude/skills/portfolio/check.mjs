/* Checks the portfolio data before publishing. Run from the repo root. */
import fs from "node:fs";

const read = (f) => JSON.parse(fs.readFileSync(`data/${f}.json`, "utf8"));
const projects = read("projects");
const cases = read("case-studies");
const TAGS = ["agents", "voice", "automation", "ml", "product"];
const problems = [];
const bad = (where, what) => problems.push(`${where}: ${what}`);

/* width and height from a WebP header */
function webpSize(file) {
  const b = fs.readFileSync(file);
  const kind = b.toString("latin1", 12, 16);
  if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === "VP8L") { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  return null;
}

function image(where, i, maxKB) {
  const file = i.src.replace(/^\//, "");
  if (!fs.existsSync(file)) return bad(where, `missing picture ${i.src}`);
  if (!i.alt) bad(where, `no alt text on ${i.src}`);
  const size = file.endsWith(".webp") && webpSize(file);
  if (!size) return bad(where, `${i.src} isn't WebP`);
  if (Math.abs(size[0] / size[1] - i.w / i.h) > 0.02) bad(where, `${i.src} is ${size.join("x")}, data says ${i.w}x${i.h}`);
  const kb = fs.statSync(file).size / 1024;
  if (kb > maxKB) bad(where, `${i.src} is ${Math.round(kb)} KB, aim for under ${maxKB}`);
}

const seen = new Set();
let withoutPicture = null;
for (const p of projects) {
  if (seen.has(p.id)) bad(p.id, "id used twice");
  seen.add(p.id);
  if (!/^[a-z0-9-]+$/.test(p.id)) bad(p.id, "id must be lowercase-with-dashes");
  for (const k of ["title", "domain", "oneliner", "stack"]) if (!p[k]) bad(p.id, `${k} is empty`);
  if (!p.bullets?.length) bad(p.id, "no bullets");
  if (!p.tags?.length || p.tags.some((t) => !TAGS.includes(t))) bad(p.id, `tags must come from ${TAGS.join(", ")}`);
  if (p.image) {
    if (withoutPicture) bad(p.id, `has a picture but comes after ${withoutPicture}, which has none`);
    image(p.id, p.image, 80);
  } else withoutPicture ??= p.id;
}
for (const c of cases) {
  if (!seen.has(c.id)) bad(c.id, "case study without a project");
  if (!/^\d{4}-\d\d-\d\d$/.test(c.published)) bad(c.id, "published must be YYYY-MM-DD");
  for (const k of ["title", "titleTag", "headline", "description", "status", "summary"]) if (!c[k]) bad(c.id, `${k} is empty`);
  if (/\.$/.test(c.headline)) bad(c.id, "headline ends with a full stop, the page adds one");
  for (const s of c.sections) for (const i of s.images || []) image(c.id, i, 120);
}
for (const e of [...projects, ...cases]) if (JSON.stringify(e).includes("\u2014")) bad(e.id, "contains an em dash");

console.log(problems.length ? problems.join("\n") : `ok: ${projects.length} projects, ${cases.length} case studies`);
process.exit(problems.length ? 1 : 0);
