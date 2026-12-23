import preset from '@agentrelay/ui/tailwind-preset';
import type { Config } from 'tailwindcss';

export default {
  presets: [preset],
  content: ['./index.html', './src/**/*.tsx', '../../packages/ui/src/**/*.tsx'],
} satisfies Config;
