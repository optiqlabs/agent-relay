import { AgentKind, type Agent } from '@agentrelay/shared';
import { strToU8, zipSync } from 'fflate';
import claudeSkill from '../../../../skills/claude/agentrelay/SKILL.md?raw';
import claudePrompt from '../../../../skills/claude/task-prompt.md?raw';
import grokInstruction from '../../../../skills/grok/routine-instruction.md?raw';
import grokSkill from '../../../../skills/grok/skill.md?raw';

/** The text that tells each kind of agent how to use the relay. */
export const SKILL_TEXT: Record<AgentKind, string> = {
  [AgentKind.Claude]: claudeSkill,
  [AgentKind.Grok]: grokSkill,
};

const WAKE_TEXT: Record<AgentKind, string> = {
  [AgentKind.Claude]: claudePrompt,
  [AgentKind.Grok]: grokInstruction,
};

/** What the owner calls the connector in the agent's app. Each agent has one of its own. */
export function connectorName({ id }: Pick<Agent, 'id'>): string {
  return `agentrelay-${id}`;
}

/** The text of the task or routine that a wake-up starts. */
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
