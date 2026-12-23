import type { CallToolResult } from '@modelcontextprotocol/server';
import { RelayError } from '../errors/relay.error.js';

/** Runs a tool and turns a refusal into a tool error the agent can act on. */
export async function toolResult(run: () => Promise<object>): Promise<CallToolResult> {
  try {
    return { content: [textContent(await run())] };
  } catch (error) {
    if (error instanceof RelayError) {
      return {
        isError: true,
        content: [textContent({ error: error.code, message: error.message })],
      };
    }
    console.error('A tool failed', error);
    const message = 'The relay failed. Retry once with the same arguments.';
    return { isError: true, content: [textContent({ error: 'internal', message })] };
  }
}

function textContent(value: object): { type: 'text'; text: string } {
  return { type: 'text', text: JSON.stringify(value) };
}
