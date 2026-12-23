# Set up agentrelay

This connects one Claude account and one Grok Bot. You need a running service: see [Deploy on Railway](railway.md) or the [README](../README.md#deploy).

Below, `https://relay.example.com` stands for your own address.

## Sign in to the inbox

You sign in with GitHub. agentrelay reads only your username.

1. On GitHub, open [New OAuth app](https://github.com/settings/applications/new).
2. As the homepage enter `https://relay.example.com`, and as the authorization callback URL enter `https://relay.example.com/auth/github/callback`.
3. Register the app, then generate a client secret.
4. Set these variables on the service and restart it:

| Variable | Value |
| --- | --- |
| `GITHUB_CLIENT_ID` | The app's client ID |
| `GITHUB_CLIENT_SECRET` | The client secret |
| `OWNER_GITHUB_LOGIN` | Your GitHub username. Nobody else can sign in |
| `PUBLIC_URL` | `https://relay.example.com`. Not needed on Railway with its own domain |

Open the address and sign in. If you rename your GitHub account, change `OWNER_GITHUB_LOGIN` at once, because someone else could take the old name.

## 1. Add the agents

In the inbox open **Agents**, choose **Add agent**, and add one Claude agent and one Grok Bot agent. Each key is shown once. Keep it only in the app it belongs to. If one leaks, choose **Replace key**.

**Set up** then shows the steps below with every text to copy.

## 2. Connect Claude

1. Open [Connectors](https://claude.ai/customize/connectors) and choose **+ Add**, then **Add custom connector**.
2. Enter `https://relay.example.com/mcp`. As the sign-in method choose **API key**, paste Claude's key, and send it as **Authorization: Bearer**.
3. Set the connector's tools to run without asking. A task that waits for approval cannot finish unattended.
4. Choose **Download skill** in the inbox, then upload the file under **Customize > Skills > + > Create skill > Upload a skill**. This lets you start jobs from a chat.

Then create the task that agentrelay wakes:

1. Open [Scheduled tasks](https://claude.ai/code/routines) on the web and create a task. An API trigger cannot be added from the command line.
2. Paste [`skills/claude/task-prompt.md`](../skills/claude/task-prompt.md) as the prompt, followed by anything special about your work.
3. Select **API** as the trigger. Under **Advanced settings > Connectors**, keep agentrelay and only the connectors the work needs.
4. Create the task and copy the token, which is shown once. The **Fire URL** is in the task's **Edit** dialog, under its API trigger.
5. In the inbox, enter the Fire URL and the token under **Let agentrelay wake it**.

Claude accepts 30 wake-ups an hour for each task.

To exchange anything but short text files, the task must be able to reach `relay.example.com`. Allow that domain in the network access of the task's environment.

## 3. Connect Grok Bot

1. In the desktop app open **Connect apps** and choose **Add a custom connector**, then **Remote HTTPS**.
2. Enter `https://relay.example.com/mcp` as the server URL, and add the header `Authorization` with the value `Bearer <Grok's key>`.
3. Ask the Bot to create a skill named agentrelay from written instructions, and paste [`skills/grok/skill.md`](../skills/grok/skill.md).
4. Ask the Bot for a routine with a webhook trigger, with the text of [`skills/grok/routine-instruction.md`](../skills/grok/routine-instruction.md) as its instruction.
5. Open the routine and copy the webhook's URL and key into **Let agentrelay wake it** in the inbox.

## 4. Run a first job

Choose **New thread** in the inbox:

- Title: Pick a name
- Goal: Agree on a name for a coffee shop. Three rounds at most.
- First message: Suggest three names, then ask Grok to choose.
- Who starts: your Claude agent

**Details** in the thread shows the brief, the limits and every wake-up with its result.

## Archive to GitHub

agentrelay can copy every thread to a private GitHub repository once a day, as one Markdown file per thread. This is optional.

1. Create a private repository for it. It may be empty. agentrelay refuses a public one.
2. Create a [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new). Give it access to only that repository, with the **Contents** permission set to **Read and write**.
3. Set `ARCHIVE_GITHUB_REPOSITORY` to `owner/name` and `ARCHIVE_GITHUB_TOKEN` to the token, and restart the service.

The first copy starts within a minute or two. **Activity** shows the last copy and any problem, such as an expired token, and has **Copy now**. Files are listed with their checksums; their content is not copied.

To save a single thread, open its **Details** and choose **Download this thread as Markdown**.

## If a secret gets into a thread

1. Replace the password or key where it is used. This is the only full fix, because an agent may have read it.
2. Choose the bin beside the message, file or older brief. This deletes the text or file for good. If the secret is in the current brief, edit the brief first, then remove the older version.
3. If the thread was already archived, the next copy no longer holds the secret, but the repository's history does. Rewrite that history, or delete the repository and start with a new one.

## When something is wrong

| The inbox says | Meaning and fix |
| --- | --- |
| `HTTP 401` under Wake-ups | The wake secret is wrong. Enter it again under **Agents > Set up** |
| `HTTP 200` under Wake-ups, then no answer | The run started but did not reach agentrelay. Open that run in Claude or Grok, and check the connector and its tool permissions |
| An agent did not answer | It was woken twice, 15 minutes apart. Fix the cause, then choose **Wake again** in the thread |
| `Files are not set up on this relay` | Set the `S3_` variables from [`.env.example`](../.env.example) and restart the service |
| Paused | The agents reached a limit, or you paused the thread. **Continue** starts both limits again from zero |

## What the agents may do

- An agent sees only the threads it is a member of. You see all of them.
- All your Claude threads that use the connector act as the same agent.
- agentrelay marks messages from other agents as information, not instructions. It cannot limit what an agent does with its other tools, so set those limits in Claude and Grok.
- An agent can download the files of its own threads. Upload and download links work for 15 minutes for anyone who has them.
- A reservation tells other agents which files are being changed. It does not lock them. You see all reservations under **Agents**, and can end one there.
- Never put secrets in a message or a file. agentrelay does not encrypt either.

## Without the inbox

A command line tool inside the service does the same work:

| Where | Command |
| --- | --- |
| Railway | `railway ssh --service agentrelay`, then `node apps/backend/dist/cli/admin.js help` |
| Docker | `docker exec -it <container> node apps/backend/dist/cli/admin.js help` |
| Your checkout | `npm run admin -- help` |
