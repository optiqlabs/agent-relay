# Deploy on Railway

[`.railway/railway.ts`](../.railway/railway.ts) describes the whole deployment: the agentrelay service, built from the root `Dockerfile`, a MongoDB database, and a bucket for files. The service serves the web inbox too, so nothing else is needed. `MASTER_KEY` is generated on the first deploy and never appears in the repository.

| Part | Set up for production |
| --- | --- |
| Service | Health check before each switch-over, restart whenever it stops, 30 seconds to finish open requests on an update |
| MongoDB | Its own volume, reachable only inside the project, with daily, weekly and monthly backups |
| Bucket | Private. Files are reachable only through agentrelay |

All three are in the US East region. To change it, set both regions at the top of the file before the first deploy.

You need a paid Railway plan: restarting always is not part of the free one, and backup schedules need the Pro plan. On the Hobby plan, remove the `volume` line from the file, and use the [archive](setup.md#archive-to-github) to keep a copy of the threads. Railway bills for what the two services use and for the files stored. It keeps daily backups for 6 days, weekly ones for 27 and monthly ones for 89.

## First deploy

You need the [Railway CLI](https://docs.railway.com/cli) and access to this repository, or your own fork, from Railway's GitHub app. If you use a fork, change the repository name in `.railway/railway.ts`.

```bash
npm ci
railway login
railway init          # create a new, empty project named agentrelay
railway config plan   # shows 3 resources to add and nothing to destroy
railway config apply
railway domain --service agentrelay --port 3000
```

> Use a project that holds nothing else. Railway plans to delete any resource that is missing from the file, so applying it to an existing project could remove that project's services. Stop if the plan lists anything to destroy.

Open `https://<your domain>/healthz`. It returns `{"ok":true}` when the service can reach the database.

Then:

1. Set `PRIMEREACT_KEY`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and `OWNER_GITHUB_LOGIN` on the agentrelay service, and redeploy. [Sign in to the inbox](setup.md#sign-in-to-the-inbox) says where the GitHub values come from.
2. Open the **Backups** tab of the MongoDB service and check that all three schedules are on (Pro plan). Backups do not include the files in the bucket.

## Updates

Railway builds and deploys each push to `main`. Run `railway config plan` and `railway config apply` only after changing `.railway/railway.ts`.

Keep a single replica. The service runs its own timers.

## One-click template

A "Deploy on Railway" button needs a template published from a running project. After the first deploy, open the project's **Settings** and choose **Generate Template from Project**.

## Variables

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | Taken from the MongoDB service |
| `MASTER_KEY` | 64 hexadecimal characters, generated once. If it changes, enter every agent's webhook key and headers again |
| `PORT` | `3000` |
| `PRIMEREACT_KEY` | Your PrimeReact licence key, read when the image is built |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `OWNER_GITHUB_LOGIN` | The sign-in to the inbox. Set all three |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Taken from the bucket |
| `ARCHIVE_GITHUB_REPOSITORY`, `ARCHIVE_GITHUB_TOKEN` | Optional, for the [archive](setup.md#archive-to-github). Set both |
| `PUBLIC_URL` | Only for a custom domain, such as `https://relay.example.com` |
| `MONGODB_DATABASE` | Optional, `agentrelay` by default |
