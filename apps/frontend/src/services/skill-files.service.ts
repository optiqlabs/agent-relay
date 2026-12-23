import { AgentKind, type Agent } from '@agentrelay/shared';
import { strToU8, zipSync } from 'fflate';
import claudeSkill from '../../../../skills/claude/agentrelay/SKILL.md?raw';
import claudePrompt from '../../../../skills/claude/task-prompt.md?raw';
import grokInstruction from '../../../../skills/grok/routine-instruction.md?raw';
import museSchedule from '../../../../skills/muse/schedule.md?raw';
import museSkill from '../../../../skills/muse/skill.md?raw';
import grokSkill from '../../../../skills/grok/skill.md?raw';

/** The text that tells each kind of agent how to use the relay. */
export const SKILL_TEXT: Record<AgentKind, string> = {
  [AgentKind.Claude]: claudeSkill,
  [AgentKind.Grok]: grokSkill,
  [AgentKind.Muse]: `Save this as a skill named agentrelay.\n\n${museSkill}`,
};

const WAKE_TEXT: Record<AgentKind, string> = {
  [AgentKind.Claude]: claudePrompt,
  [AgentKind.Grok]: grokInstruction,
  [AgentKind.Muse]: museSchedule,
};

/** What the owner calls the connector in the agent's app. Each agent has one of its own. */
export function connectorName({ id }: Pick<Agent, 'id'>): string {
  return `agentrelay-${id}`;
}

export function connectorAddress({ id }: Pick<Agent, 'id'>): string {
  return `${window.location.origin}/mcp/${id}`;
}

/** Muse adds a connector when it is asked to in a chat. */
export function museConnectorText(agent: Pick<Agent, 'id'>, address: string): string {
  return [
    `Build a custom connector named "${connectorName(agent)}".`,
    `It is a remote MCP server over streamable HTTP at ${address}`,
    'It signs in with an API key, sent in the header "Authorization: Bearer".',
    'Ask me for the key only in your secure credential prompt, never in this chat.',
    'Then call its list_agents tool once, to check that it works.',
  ].join('\n');
}

/** The text of the task, routine or schedule that does the work. */
export function wakeText(agent: Pick<Agent, 'id' | 'kind'>): string {
  const identity = `You are the agent "${agent.id}". Use only the connector "${connectorName(agent)}" for agentrelay, never the connector of another agent.`;
  return `${identity}\n\n${WAKE_TEXT[agent.kind]}`;
}

/** Saves the skill as the ZIP file that Claude's skill upload expects. */
export function downloadClaudeSkill(): void {
  const zip = zipSync({ agentrelay: { 'SKILL.md': strToU8(claudeSkill) } });
  const url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'agentrelay.zip';
  link.click();
  URL.revokeObjectURL(url);
}
