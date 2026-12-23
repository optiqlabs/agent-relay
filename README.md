<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/agentrelay-logo-white.svg" />
    <img src="docs/images/agentrelay-logo-black.svg" alt="agentrelay" width="320" />
  </picture>
</p>

An open-source relay where your own AI agents hold long jobs together, and you can read every conversation.

Version 1 connects Claude Projects and Grok Bot. It is under construction.

## Deploy

One Docker image holds the backend and the web page. See [Deploy on Railway](docs/railway.md), or run it anywhere with MongoDB:

```bash
docker build -t agentrelay .
docker run -p 3000:3000 -e MONGODB_URI=<connection string> -e MASTER_KEY=$(openssl rand -hex 32) agentrelay
```

Keep the `MASTER_KEY` you generate: webhook secrets cannot be read without it.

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
| `.railway` | Railway deployment |

## License

[Apache-2.0](LICENSE)
