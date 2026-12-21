import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const publicDir = resolve(root, "public");
const port = Number(process.env.PORT || 3000);
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function sendJson(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

async function readRequestBody(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 32_000) {
      throw Object.assign(new Error("Request body is too large."), { status: 413 });
    }
  }
  try {
    return JSON.parse(body);
  } catch {
    throw Object.assign(new Error("Request body must be valid JSON."), { status: 400 });
  }
}

function normalizeStoryboard(content) {
  const json = content.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  const storyboard = JSON.parse(json);
  if (
    typeof storyboard.title !== "string" ||
    typeof storyboard.description !== "string" ||
    !Array.isArray(storyboard.scenes) ||
    storyboard.scenes.length === 0
  ) {
    throw new Error("The AI response did not contain a valid storyboard.");
  }

  const scenes = storyboard.scenes.slice(0, 12).map((scene) => {
    if (
      typeof scene.narration !== "string" ||
      typeof scene.visual !== "string" ||
      typeof scene.onScreenText !== "string"
    ) {
      throw new Error("The AI response contains an invalid scene.");
    }
    return {
      narration: scene.narration.slice(0, 1_000),
      visual: scene.visual.slice(0, 500),
      onScreenText: scene.onScreenText.slice(0, 160),
    };
  });

  return {
    title: storyboard.title.slice(0, 160),
    description: storyboard.description.slice(0, 1_000),
    hashtags: Array.isArray(storyboard.hashtags)
      ? storyboard.hashtags.filter((tag) => typeof tag === "string").slice(0, 12)
      : [],
    scenes,
  };
}

async function generateStoryboard(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw Object.assign(new Error("Request body must be a JSON object."), { status: 400 });
  }
  if (!process.env.OPENAI_API_KEY) {
    throw Object.assign(new Error("AI generation is not configured. Add OPENAI_API_KEY to the server environment."), {
      status: 503,
    });
  }

  const { topic, language, style, audience, duration } = input;
  if (
    typeof topic !== "string" ||
    topic.trim().length < 3 ||
    topic.length > 500 ||
    !["Arabic", "English"].includes(language) ||
    typeof style !== "string" ||
    typeof audience !== "string" ||
    !Number.isInteger(duration) ||
    duration < 15 ||
    duration > 600
  ) {
    throw Object.assign(new Error("Please provide a topic, supported language, style, audience, and duration (15–600 seconds)."), {
      status: 400,
    });
  }

  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Create an original YouTube video storyboard. Return only a JSON object with title, description, hashtags (array of strings), and scenes (array of objects with narration, visual, onScreenText). Use 3-8 scenes, match the requested duration and language, keep onScreenText concise, and make visual descriptions suitable for animated text motion graphics. Do not include copyrighted lyrics or imitate a living creator.",
        },
        {
          role: "user",
          content: `Topic: ${topic.trim()}\nLanguage: ${language}\nStyle: ${style.slice(0, 100)}\nAudience: ${audience.slice(0, 120)}\nDuration: ${duration} seconds`,
        },
      ],
    }),
    signal: AbortSignal.timeout(60_000),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload.error?.message || `AI provider returned HTTP ${response.status}.`;
    throw Object.assign(new Error(message), { status: 502 });
  }
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw Object.assign(new Error("The AI provider returned no storyboard."), { status: 502 });
  }
  try {
    return normalizeStoryboard(content);
  } catch (error) {
    throw Object.assign(new Error(`Could not read the AI response: ${error.message}`), { status: 502 });
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  if (request.method === "GET" && url.pathname === "/api/health") {
    return sendJson(response, 200, { configured: Boolean(process.env.OPENAI_API_KEY) });
  }

  if (request.method === "POST" && url.pathname === "/api/generate") {
    try {
      const input = await readRequestBody(request);
      const storyboard = await generateStoryboard(input);
      return sendJson(response, 200, storyboard);
    } catch (error) {
      const status = Number.isInteger(error.status) ? error.status : 502;
      return sendJson(response, status, { error: error.message || "Storyboard generation failed." });
    }
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return sendJson(response, 405, { error: "Method not allowed." });
  }

  const requestedPath = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const filePath = resolve(publicDir, `.${requestedPath}`);
  if (filePath !== publicDir && !filePath.startsWith(`${publicDir}${sep}`)) {
    return sendJson(response, 403, { error: "Forbidden." });
  }

  try {
    const content = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type": mimeTypes[extname(filePath)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    return response.end(request.method === "HEAD" ? undefined : content);
  } catch {
    return sendJson(response, 404, { error: "Not found." });
  }
});

server.listen(port, () => {
  console.log(`AI YouTube Studio is running at http://localhost:${server.address().port}`);
});
