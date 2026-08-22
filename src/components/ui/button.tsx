import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] outline-none focus-visible:ring-4 focus-visible:ring-ring/20 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary px-5 text-primary-foreground shadow-sm hover:bg-primary-strong",
        secondary:
          "border border-border bg-surface/90 px-5 text-foreground shadow-sm hover:border-primary/30 hover:bg-surface-raised",
        ghost: "px-4 text-muted-strong hover:bg-surface-muted hover:text-foreground",
        outline:
          "border border-border bg-transparent px-5 text-foreground hover:border-primary/40 hover:bg-primary-soft",
        destructive:
          "bg-danger px-5 text-white shadow-sm hover:bg-danger/90",
      },
      size: {
        default: "h-11",
        sm: "h-11 min-h-11 px-4 text-xs",
        lg: "h-13 min-h-13 px-7 text-base",
        icon: "size-11 min-h-11 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Component = asChild ? Slot : "button";

  return (
    <Component
      className={cn(buttonVariants({ variant, size, className }))}
      data-slot="button"
      {...props}
    />
  );
}

export { Button, buttonVariants };
