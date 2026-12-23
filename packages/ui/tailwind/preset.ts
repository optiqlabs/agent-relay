import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';

const token = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;
const pair = (name: string) => ({ DEFAULT: token(name), foreground: token(`${name}-foreground`) });

/** The scales of the design system. Each app adds its own `content`. */
export default {
  content: [],
  theme: {
    extend: {
      colors: {
        border: token('border'),
        input: token('input'),
        ring: token('ring'),
        background: token('background'),
        foreground: token('foreground'),
        primary: pair('primary'),
        secondary: pair('secondary'),
        muted: pair('muted'),
        accent: pair('accent'),
        card: pair('card'),
        popover: pair('popover'),
        sidebar: pair('sidebar'),
      },
      opacity: { 8: '0.08' },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: { control: '0 1px 2px 0 rgb(0 0 0 / 0.07)' },
      // Below `xs` there is only this step, for labels and counts.
      fontSize: { '2xs': ['0.6875rem', { lineHeight: '1rem' }] },
      fontFamily: { sans: ['Google Sans Variable', 'system-ui', 'sans-serif'] },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'fade-out': { from: { opacity: '1' }, to: { opacity: '0' } },
        'slide-in-from-left': { from: { transform: 'translateX(-100%)' } },
        'slide-out-to-left': { to: { transform: 'translateX(-100%)' } },
        'slide-in-from-right': { from: { transform: 'translateX(100%)' } },
        'slide-out-to-right': { to: { transform: 'translateX(100%)' } },
        'slide-in-from-bottom': { from: { transform: 'translateY(100%)' } },
        'slide-out-to-bottom': { to: { transform: 'translateY(100%)' } },
      },
      animation: {
        'fade-in': 'fade-in 150ms ease-out',
        'fade-out': 'fade-out 150ms ease-in forwards',
        'slide-in-from-left': 'slide-in-from-left 220ms cubic-bezier(0.32, 0.72, 0, 1)',
        'slide-out-to-left': 'slide-out-to-left 180ms ease-in forwards',
        'slide-in-from-right': 'slide-in-from-right 220ms cubic-bezier(0.32, 0.72, 0, 1)',
        'slide-out-to-right': 'slide-out-to-right 180ms ease-in forwards',
        'slide-in-from-bottom': 'slide-in-from-bottom 260ms cubic-bezier(0.32, 0.72, 0, 1)',
        'slide-out-to-bottom': 'slide-out-to-bottom 200ms ease-in forwards',
      },
    },
  },
  plugins: [
    plugin((api) => {
      api.addUtilities({
        // Grows the touch area to 44px on touch screens, without changing the layout.
        '.tap-target:not(.absolute):not(.fixed):not(.sticky)': { position: 'relative' },
        '@media (pointer: coarse)': {
          '.tap-target::after': {
            content: '""',
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: '100%',
            height: '100%',
            'min-width': '44px',
            'min-height': '44px',
            transform: 'translate(-50%, -50%)',
          },
        },
        '.pulse-vignette': {
          'mask-image': 'radial-gradient(ellipse 110% 90% at 50% 50%, #000 25%, transparent 95%)',
        },
        // Scrolls without a scroll bar, in dialogs, drawers and the navigation.
        '.scrollbar-none': { 'scrollbar-width': 'none' },
        '.scrollbar-none::-webkit-scrollbar': { display: 'none' },
        // Keeps clear of the notch and the home indicator.
        '.pt-safe': { 'padding-top': 'max(0.75rem, env(safe-area-inset-top, 0px))' },
        '.pb-safe': { 'padding-bottom': 'max(1rem, env(safe-area-inset-bottom, 0px))' },
        '.pl-safe': { 'padding-left': 'env(safe-area-inset-left, 0px)' },
        '.pr-safe': { 'padding-right': 'env(safe-area-inset-right, 0px)' },
      });
    }),
  ],
} satisfies Config;
