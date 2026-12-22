# AI YouTube Studio

An open-source, Arabic-first studio for turning an idea into an AI-assisted video storyboard and an animated WebM video. Write a prompt, generate a script and scenes with an OpenAI-compatible model, edit the storyboard, then export a video right in your browser.

## Features

- Arabic and English script generation with configurable style, audience, and duration.
- Bring your own API key: the key stays on the server and is never sent to the browser.
- Edit scene narration and on-screen text before exporting.
- Render a 9:16 Shorts or 16:9 landscape motion-graphics video as WebM.
- Try the built-in sample storyboard without an AI API key.
- No third-party runtime dependencies.

> The first version exports motion graphics and text as a silent WebM. It does not generate images, voice narration, or MP4 files.

## Run locally

Requires Node.js 18 or newer.

```sh
npm start
```

Open [http://localhost:3000](http://localhost:3000). To enable AI generation, start the server with an API key:

```sh
OPENAI_API_KEY=your-key npm start
```

Optional environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `OPENAI_API_KEY` | — | API key for an OpenAI-compatible chat completions endpoint |
| `AI_BASE_URL` | `https://api.openai.com/v1` | Provider API base URL |
| `AI_MODEL` | `gpt-4o-mini` | Chat completions model |
| `PORT` | `3000` | Local web server port |

Keep API keys private. Do not commit them or expose them in client-side code.

## Development

```sh
npm test
```

## Android APK

The repository includes a Capacitor Android project. Build a debug APK locally:

```sh
npm install
npm run android:build
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

An unsigned debug APK can also be built by GitHub Actions. Open **Actions → Build Android APK → Run workflow** in the repository, then download `app-debug` from the completed run's artifacts.

## License

MIT
