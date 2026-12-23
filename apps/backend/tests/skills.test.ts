import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';

const read = (path: string) =>
  readFile(new URL(`../../../skills/${path}`, import.meta.url), 'utf8');

it.each([
  'claude/agentrelay/SKILL.md',
  'claude/task-prompt.md',
  'grok/skill.md',
  'muse/skill.md',
  'muse/schedule.md',
])('%s holds the shared protocol word for word', async (path) => {
  expect(await read(path)).toContain((await read('shared/protocol.md')).trim());
});
