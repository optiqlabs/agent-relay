import * as DialogPrimitive from '@radix-ui/react-dialog';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '../utils/cn.util';

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

const sheetVariants = cva(
  'fixed inset-y-0 z-50 flex h-dvh flex-col shadow-2xl focus:outline-none',
  {
    variants: {
      side: {
        left: 'left-0 w-72 max-w-[85%] pl-safe data-[state=closed]:animate-slide-out-to-left data-[state=open]:animate-slide-in-from-left',
        right:
          'right-0 w-full bg-card pr-safe data-[state=closed]:animate-slide-out-to-right data-[state=open]:animate-slide-in-from-right sm:max-w-md',
      },
    },
    defaultVariants: { side: 'left' },
  },
);

/** A panel at one side of the window. */
export function SheetContent({
  side,
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & VariantProps<typeof sheetVariants>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
      <DialogPrimitive.Content className={cn(sheetVariants({ side }), className)} {...props} />
    </DialogPrimitive.Portal>
  );
}

export function SheetTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn('text-lg font-bold tracking-tight', className)}
      {...props}
    />
  );
}
