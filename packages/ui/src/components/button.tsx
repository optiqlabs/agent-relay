import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLMotionProps } from 'motion/react';
import * as m from 'motion/react-m';
import type { ReactNode } from 'react';
import { SPRING } from '../constants/motion';
import { cn } from '../utils/cn.util';

const buttonVariants = cva(
  'tap-target inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-control hover:bg-primary/85',
        destructive: 'bg-foreground text-background shadow-control hover:bg-foreground/80',
        outline: 'border border-input bg-card shadow-control hover:bg-muted',
        ghost: 'text-foreground hover:bg-muted',
      },
      size: {
        default: 'h-9 px-4',
        sm: 'h-8 rounded-md px-3 text-xs [&_svg]:size-3.5',
        icon: 'size-8',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

type ButtonProps = Omit<HTMLMotionProps<'button'>, 'children'> &
  VariantProps<typeof buttonVariants> & {
    children?: ReactNode;
    /** Gives the look of a button to its only child, such as a link. */
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild, children, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) return <Slot className={classes}>{children}</Slot>;
  return (
    <m.button
      type="button"
      className={classes}
      whileTap={{ scale: 0.97 }}
      transition={SPRING.snap}
      {...props}
    >
      {children}
    </m.button>
  );
}
