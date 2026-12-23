import { createContext } from 'react';
import type { AgentDirectory } from '../interfaces/agent-directory.interface';

export const AgentsContext = createContext<AgentDirectory | undefined>(undefined);
