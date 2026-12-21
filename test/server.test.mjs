import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { after, before, test } from "node:test";

let server;
let baseUrl;

before(async () => {
  server = spawn(process.execPath, ["server.mjs"], {
    cwd: new URL("..", import.meta.url),
    env: { ...process.env, PORT: "0", OPENAI_API_KEY: "" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  server.stdout.setEncoding("utf8");
  server.stdout.on("data", (chunk) => {
    output += chunk;
  });
  const timeout = setTimeout(() => server.kill("SIGTERM"), 5_000);
  try {
    while (!output.includes("http://localhost:")) {
      const [chunk] = await once(server.stdout, "data");
      output += chunk;
    }
    baseUrl = output.match(/http:\/\/localhost:(\d+)/)?.[0];
    assert.ok(baseUrl, "server should print its listening port");
  } finally {
    clearTimeout(timeout);
  }
});

after(() => {
  if (server && server.exitCode === null) server.kill("SIGTERM");
});

test("serves the app and reports that AI is not configured", async () => {
  const [pageResponse, healthResponse] = await Promise.all([
    fetch(baseUrl),
    fetch(`${baseUrl}/api/health`),
  ]);
  assert.equal(pageResponse.status, 200);
  assert.match(await pageResponse.text(), /استوديو يوتيوب/);
  assert.deepEqual(await healthResponse.json(), { configured: false });
});

test("rejects malformed JSON and missing AI configuration explicitly", async () => {
  const malformed = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(malformed.status, 400);
  assert.match((await malformed.json()).error, /valid JSON/);

  const unconfigured = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic: "A useful topic",
      language: "English",
      style: "Educational",
      audience: "Beginners",
      duration: 30,
    }),
  });
  assert.equal(unconfigured.status, 503);
  assert.match((await unconfigured.json()).error, /OPENAI_API_KEY/);
});
