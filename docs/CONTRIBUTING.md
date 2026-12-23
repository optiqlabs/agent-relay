# Contributing to agentrelay

[Back to the README](../README.md)

Thank you for helping. Bug reports, ideas, documentation and code are all welcome.

## Report a bug or suggest a change

[Open an issue](https://github.com/optiqlabs/agent-relay/issues). For a bug, say what you did, what you expected and what happened, and include the commit you are running. Remove keys, tokens and webhook secrets from anything you paste.

For a large change, open an issue before you write code, so that we can agree on the approach.

If you find a security problem, do not describe it in a public issue. Open one that only asks for a private way to report it.

## Set up

Fork the repository and clone your fork. Then follow [Develop](../README.md#develop) in the README to install and run it. The [design](design.md) explains how the parts fit together.

## Make a change

1. Create a branch from `main` with a conventional name, such as `feat/thread-labels`, `fix/search-order` or `chore/update-hono`.
2. Keep the change to one purpose, and add or update tests for backend behaviour.
3. Run the same checks as CI, in this order:

   ```bash
   npm run typecheck
   npm run lint
   npm test
   ```

   The tests start their own MongoDB, which is downloaded the first time.
4. Open a pull request against `main`. Say what changed and why, and add a screenshot if the inbox looks different.

### Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org), such as `fix(backend): keep the search order`. CI checks every message.

### Code

- Write TypeScript, and keep it simple.
- Keep enums, interfaces and utils in their own files, named like the ones around them, such as `actor-type.enum.ts` and `agent-record.interface.ts`.
- Put types that both the backend and frontend use in `packages/shared`.
- In the inbox, use the components and colours of `packages/ui`: black, white and greys, with Google Sans.
- Never commit keys, tokens or a `.env` file.

## Licence of your contribution

agentrelay is under the [PolyForm Noncommercial License 1.0.0](../LICENSE.md), which does not allow commercial use. By contributing, you agree that your work is shared under the same licence, and you confirm that you have the right to share it. If you include someone else's work, say so in the pull request and add its licence to [the third-party notices](third-party-notices.md).
