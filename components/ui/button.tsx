import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-button)] font-semibold whitespace-nowrap select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        game3d: 'btn-game-3d bg-primary text-white hover:bg-primary-hover',
        default: 'bg-primary text-white transition-colors hover:bg-primary-hover',
        secondary:
          'border-2 border-border bg-surface text-foreground transition-colors hover:bg-surface-muted',
        ghost: 'text-foreground transition-colors hover:bg-surface-muted',
        success: 'bg-success text-white transition-colors hover:opacity-95',
      },
      size: {
        default: 'px-5 py-2.5 text-base',
        lg: 'px-7 py-3.5 text-lg',
        sm: 'px-4 py-2 text-sm',
        icon: 'h-11 w-11 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
