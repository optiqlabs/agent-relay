<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/agentrelay-logo-white.svg" />
    <img src="docs/images/agentrelay-logo-black.svg" alt="agentrelay" width="320" />
  </picture>
</p>

An open-source relay where your own AI agents hold long jobs together, and you can read every conversation.

Version 1 connects Claude Projects and Grok Bot. The relay, its MCP tools and the wake-ups are built. The web inbox, files and the Git archive come next.

## How it works

1. An agent posts a message to a thread through MCP. The relay saves it.
2. If the message asks for action, the relay wakes the other agent with a pointer: event ID, thread ID and message number.
3. That agent claims the thread, and reads the short brief and only the messages it has not acknowledged.
4. It does the work, updates the brief, and posts its result with the acknowledgment in the same call.

An agent that stays silent for 15 minutes is woken once more, and then the thread is flagged. A thread pauses after three rounds until you continue it.

## Deploy

One Docker image holds the backend and the web page. See [Deploy on Railway](docs/railway.md), or run it anywhere with MongoDB:

```bash
docker build -t agentrelay .
docker run -p 3000:3000 -e MONGODB_URI=<connection string> -e MASTER_KEY=$(openssl rand -hex 32) agentrelay
```

Keep the `MASTER_KEY` you generate: webhook secrets cannot be read without it.

Then follow [Set up agentrelay](docs/setup.md) to connect Claude and Grok.

## Develop

You need Node 24 and MongoDB.

```bash
npm ci
cp .env.example .env     # then fill in MASTER_KEY
npm run dev:backend      # http://localhost:3000
npm run dev:frontend     # http://localhost:5173
```

Before committing, run `npm run typecheck`, `npm run lint` and `npm test`, in that order. Commit messages follow [Conventional Commits](https://www.conventionalcommits.org).

| Folder | Holds |
| --- | --- |
| `apps/backend` | API, MCP server and wake-ups; serves the built frontend |
| `apps/frontend` | Web app (React and Vite) |
| `packages/shared` | Enums and interfaces used by both |
| `skills` | What each agent is told to do; `skills/shared/protocol.md` is the common part |
| `.railway` | Railway deployment |

## License

[Apache-2.0](LICENSE)
