/* Connects with the current MCP client and the previous generation one, and checks every tool.
   node test.mjs                                    -> tests the code in src/, in this process
   node test.mjs https://mcp.firasridene.tech/mcp   -> tests a running server */

import assert from "node:assert/strict";
import * as modern from "@modelcontextprotocol/client";
import { Client as OldClient } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport as OldTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const target = process.argv[2];
const url = new URL(target || "http://local.test/mcp");
const worker = target ? null : (await import("./src/index.js")).default;
const call = worker ? (u, init) => worker.fetch(new Request(u, init)) : fetch;

async function check(label, client, transport) {
  await client.connect(transport);
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ["get_profile", "get_project", "search_projects"]);
  assert.ok(tools.every((t) => t.annotations.readOnlyHint));

  const run = async (name, args = {}) => {
    const r = await client.callTool({ name, arguments: args });
    return { ...r, data: r.isError ? null : JSON.parse(r.content[0].text) };
  };
  const me = (await run("get_profile")).data;
  assert.equal(me.name, "Firas Ridene");

  const all = (await run("search_projects")).data;
  assert.equal(all.matches, me.project_count);
  assert.equal(all.projects.length, me.project_count);

  const voice = (await run("search_projects", { query: "voice agents with Twilio" })).data;
  assert.equal(voice.projects[0].id, "vocaflow");
  assert.equal((await run("search_projects", { query: "zzzz" })).data.matches, 0);

  const one = (await run("get_project", { id: "vocaflow" })).data;
  assert.ok(one.case_study.sections.length > 2);
  assert.ok((await run("get_project", { id: "nope" })).isError);
  for (const p of all.projects) assert.equal((await run("get_project", { id: p.id })).data.id, p.id);
  await client.close();
  console.log(`ok: ${label}, ${all.matches} projects`);
}

const info = { name: "test", version: "1.0.0" };
await Promise.all([
  check("current client", new modern.Client(info, { versionNegotiation: { mode: "auto" } }), new modern.StreamableHTTPClientTransport(url, { fetch: call })),
  check("older client", new OldClient(info), new OldTransport(url, { fetch: call })),
]);

const at = (path, init) => call(new URL(path, url), { redirect: "manual", ...init });
assert.equal((await at("/")).status, 302);
assert.equal((await at("/other")).status, 404);
assert.equal((await at("/mcp", { method: "OPTIONS" })).status, 204);
const junk = await at("/mcp", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: "{oops" });
assert.equal(junk.status, 400);
const big = await at("/mcp", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" }, body: JSON.stringify({ x: "a".repeat(100000) }) });
assert.ok(big.status >= 400 && big.status < 500);
console.log("ok: routes and bad requests");

process.exit(0);
