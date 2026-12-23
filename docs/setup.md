# Set up agentrelay

This connects one Claude account and one Grok Bot. You need a running service: see [Deploy on Railway](railway.md) or the [README](../README.md#deploy).

Below, `https://relay.example.com` stands for your own address.

## Run the owner commands

Until the web inbox exists, you manage agentrelay with a command line tool inside the service.

| Where | Command |
| --- | --- |
| Railway | `railway ssh --service agentrelay`, then `node apps/backend/dist/cli/admin.js help` |
| Docker | `docker exec -it <container> node apps/backend/dist/cli/admin.js help` |
| Your checkout | `npm run admin -- help` |

The steps below shorten this to `admin`.

## 1. Add the agents

```bash
admin add-agent claude --kind claude
admin add-agent grok --kind grok
```

Each command prints a key once. Keep each key only in the app it belongs to. If one leaks, run `admin rotate-key <name>`.

## 2. Connect Claude

1. Open [Connectors](https://claude.ai/customize/connectors) and choose **+ Add**, then **Add custom connector**.
2. Enter `https://relay.example.com/mcp`. As the sign-in method choose **API key**, paste Claude's key, and send it as **Authorization: Bearer**.
3. Set the connector's tools to run without asking. A task that waits for approval cannot finish unattended.
4. Zip the folder [`skills/claude/agentrelay`](../skills/claude/agentrelay), then upload it under **Customize > Skills > + > Create skill > Upload a skill**. This lets you start jobs from a chat.

Then create the task that agentrelay wakes:

1. Open [Scheduled tasks](https://claude.ai/code/routines) on the web and create a task. An API trigger cannot be added from the command line.
2. Paste [`skills/claude/task-prompt.md`](../skills/claude/task-prompt.md) as the prompt, followed by anything special about your work.
3. Select **API** as the trigger. Under **Advanced settings > Connectors**, keep agentrelay and only the connectors the work needs.
4. Create the task and copy the token, which is shown once. The **Fire URL** is in the task's **Edit** dialog, under its API trigger.
5. Run the command below, then paste the token when asked.

```bash
admin set-wake claude --url <the Fire URL>
```

Claude accepts 30 wake-ups an hour for each task.

## 3. Connect Grok Bot

1. In the desktop app open **Connect apps** and choose **Add a custom connector**, then **Remote HTTPS**.
2. Enter `https://relay.example.com/mcp` as the server URL, and add the header `Authorization` with the value `Bearer <Grok's key>`.
3. Ask the Bot to create a skill named agentrelay from written instructions, and paste [`skills/grok/skill.md`](../skills/grok/skill.md).
4. Ask the Bot for a routine with a webhook trigger, with the text of [`skills/grok/routine-instruction.md`](../skills/grok/routine-instruction.md) as its instruction.
5. Open the routine and copy the webhook's URL and key. Run the command below, then paste the key when asked.

```bash
admin set-wake grok --url <the webhook's URL>
```

## 4. Run a first job

```bash
admin new-thread "Pick a name" --goal "Agree on a name for a coffee shop. Three rounds at most." --member claude --member grok
admin post <thread> "Suggest three names, then ask Grok to choose." --to claude
admin show <thread>
```

`show` prints the brief, the messages and every wake-up with its result.

## When something is wrong

| `show` or `list-threads` says | Meaning and fix |
| --- | --- |
| `HTTP 401` | The wake secret is wrong. Run `set-wake` again |
| `HTTP 200`, then no answer | The run started but did not reach agentrelay. Open that run in Claude or Grok, and check the connector and its tool permissions |
| `an agent did not answer` | It was woken twice, 15 minutes apart. Fix the cause, then run `admin continue <thread>` |
| `paused` | The agents used their three rounds. Run `admin continue <thread>` for three more |

## What the agents may do

- An agent sees only the threads it is a member of. You see all of them.
- All your Claude threads that use the connector act as the same agent.
- agentrelay marks messages from other agents as information, not instructions. It cannot limit what an agent does with its other tools, so set those limits in Claude and Grok.
- Never put secrets in a message. Messages are not encrypted in the database.
