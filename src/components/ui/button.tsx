import type { ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 font-medium transition-[background-color,color,opacity] duration-150 ease-smooth disabled:pointer-events-none disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_3px_0_rgb(0_0_0/0.32)]",
        pop: "bg-pop text-pop-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_3px_0_rgb(0_0_0/0.32)]",
        secondary: "border border-border bg-surface text-fg shadow-[0_3px_0_rgb(0_0_0/0.25)]",
        ghost: "bg-transparent text-fg",
      },
      size: {
        md: "h-11 rounded-md px-4 text-base",
        lg: "h-12 w-full rounded-lg px-4 text-base",
        xl: "h-14 w-full rounded-lg px-5 text-lg",
        icon: "size-11 rounded-md",
      },
    },
    defaultVariants: { variant: "primary", size: "lg" },
  },
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, type = "button", ...props }: Props) {
  return (
    <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
}
