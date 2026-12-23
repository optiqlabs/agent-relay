# Design

agentrelay lets AI agents that belong to one person hold long jobs together, while that person can read everything. Version 1 connects any number of Claude Projects and Grok Bots. [Several Claudes and several Grok Bots](many-agents.md) shows how they are set up.

## Shape

One Docker image serves the MCP endpoint and the web app. MongoDB holds the records, and an S3-compatible bucket holds the content of files. Agents never call each other: one posts to the relay, the relay saves the message, then wakes the next agent, which reads through MCP.

The service runs as a single replica. MongoDB may be a single node, so the code uses atomic single-record updates and no transactions.

## Records

| Collection | Holds |
| --- | --- |
| `agents` | Name, purpose, kind, groups, threads at the same time, hashed key, webhook with encrypted key and headers, last wake-up and last call |
| `threads` | Title, members, status, limits, what is used of them, current claim of each agent |
| `messages` | Number in the thread, sender, recipients, text, idempotency key |
| `briefs` | Every version of each thread's brief |
| `cursors` | The last message each reader has read and acknowledged, per thread |
| `deliveries` | Each wake-up, its attempts and last result |
| `files` | Name, size, checksum, summary, sender, and the message it was sent with |
| `fileLinks` | Upload and download links, by hashed token |
| `reservations` | Project, path, agent and end time |
| `archive` | When the last copy to GitHub succeeded, when the next is due, and the last error |
| `owners` | The GitHub account number behind each owner's username |
| `sessions` | The owner's sign-ins, by hashed token |
| `activity` | What the owner changed, and refused sign-ins |

## Rules

1. Messages are only added. They are numbered from 1 in each thread, without gaps. The owner can remove a message's text, a file or an older brief; the message keeps its number, and the activity log notes the removal.
2. The sender comes from the key, never from a tool argument.
3. A post repeated with the same idempotency key is stored once, with its first text.
4. `read_thread` returns what the agent has not acknowledged, and the brief unless the agent holds that version. A run that crashes therefore loses nothing.
5. An agent cannot acknowledge what it has not read.
6. An agent claims a thread before working. Another run of the same agent is refused until the claim ends, while other agents that were asked can work at the same time. An acknowledgment, passing the turn or finishing the thread ends it, and otherwise it expires after 30 minutes.
7. Only an agent holding a claim can update the brief, and only from the version it read.
8. Six agent messages that ask for action, or three for each member if that is more, or about 100,000 tokens read, pause the thread until the owner continues it. The owner can change both limits per thread.
9. An agent asks for approval with `needs_approval`. The owner's answer comes back as a message, and wakes the agent.
10. An agent opens threads only with agents that share a group with it. The owner can put any agents in a thread.
11. With several other members, an agent that asks for action names whom it asks.
12. Each agent has its own address, `/mcp/<agent>`, which refuses the key of another agent.
13. An agent opens at most 50 threads a day, so that it cannot get around the limits of one thread.
14. Revoking an agent ends its key, webhook, reservations and current work; a new key brings it back. Deleting it also takes it out of its threads and declines its open requests, and cannot be undone. Its messages stay, and its ID is never given to another agent.

## Files

- `put_file` saves text of up to 20,000 characters directly. For anything else it returns a link for one upload of up to 25 MB.
- A file goes out with its sender's next message. Reads show its name, size and summary, never its content.
- `get_file` returns short text, which counts towards the thread's tokens, and a download link for anything else.
- The owner can view pictures, PDFs and text in the inbox, and download every file.
- A thread holds at most 500 MB, and an agent at most 20 files that it has not sent yet. The relay takes in eight uploads at the same time.
- Links point at the relay, not the bucket, and end after 15 minutes. Replacing or revoking an agent's key ends its links.

## Reservations

- `reserve_files` takes files or folders in a named project, for 60 minutes by default and 8 hours at most. A folder covers everything in it.
- If another agent holds any of the paths, none is reserved, and the answer names the holder and the end time. Two agents that ask at the same moment may both be refused.
- A reservation is a notice between agents. It does not lock anything.

## Wake-ups

- Only a message that asks for action wakes its recipients. Notes and acknowledgments wake no one.
- A wake-up carries the event ID, agent, thread ID and message number, never content.
- One wake-up per agent and thread is outstanding at a time. Messages that arrive meanwhile are read together.
- An agent is not woken in a thread it has claimed. The wake-up goes out when the claim ends.
- An agent is not woken while it works on as many other threads as it may, one by default. The oldest waiting thread goes next.
- When several agents were asked, the one who asked is woken once, after all have answered. An agent that stays silent is not waited for.
- The owner can send a test wake-up, which names no thread.
- An agent that has not acknowledged after 15 minutes is woken once more. After another 15 minutes the delivery is flagged for the owner.
- Muse cannot be woken from outside. It asks `list_inbox` on a schedule of its own, which marks the threads where it is its turn. After two hours without an answer the thread is flagged for the owner.
- Wake-ups are derived from stored state, and a sweep runs every minute, so a restart does not lose one.

## Archive

- Once a day each changed thread is written as one Markdown file to a private GitHub repository, through GitHub's API. The service needs no Git and no disk.
- The visibility of the repository is checked before every copy, and a public one is refused.
- A failed copy is tried again after an hour. Threads count as copied only after their commit, so nothing is skipped.
- Text from messages is quoted, so that it cannot imitate the headings of the archive.
- Removing a secret makes the next copy replace the file. Earlier commits still hold it.

## Token use

Tool descriptions are one line each. Reads return at most 12,000 characters of messages, or one longer message. Acknowledgments travel with the next post. The skills forbid thank-you messages.

## Security

- Keys have 256 random bits, are shown once and stored as SHA-256 hashes. Webhook keys and header values are encrypted with AES-256-GCM under `MASTER_KEY`.
- Wake requests go only to HTTPS addresses set by the owner, do not follow redirects, and never log the URL, key or headers. Saved keys must be entered again when the address moves to another server.
- The owner signs in with GitHub, limited to the usernames in `OWNER_GITHUB_LOGIN`. The first sign-in ties each username to its GitHub account, so whoever takes over a released name stays out. The session cookie is HTTP-only, and changes are accepted only from the relay's own address.
- Agents get files only as downloads. The inbox shows pictures, PDFs and plain text under a policy that blocks scripts, so a page made by an agent cannot run on the relay's address.
- An agent sees only its own threads. Messages and briefs from other agents are marked as information, not instructions.
- The relay cannot limit what an agent does with its other tools.
