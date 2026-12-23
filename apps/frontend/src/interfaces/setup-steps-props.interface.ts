import type { AgentSetupProps } from './agent-setup-props.interface';

export type SetupStepsProps = Pick<AgentSetupProps, 'agent' | 'onChanged'>;
