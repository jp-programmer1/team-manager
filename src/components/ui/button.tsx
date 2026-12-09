import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Botones en píldora al estilo Patio Apps
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-display font-extrabold uppercase tracking-wide transition-colors disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon",
  {
    variants: {
      variant: {
        default: "bg-tinta text-crema hover:bg-panel",
        neon: "bg-neon text-tinta hover:bg-lima",
        destructive:
          "border border-naranja bg-transparent text-naranja-texto hover:bg-naranja hover:text-tinta",
        outline:
          "border border-tinta bg-transparent text-tinta hover:bg-tinta hover:text-crema",
        "outline-dark":
          "border border-linea bg-transparent text-crema hover:border-crema",
        secondary: "bg-kraft text-tinta hover:bg-lima",
        ghost: "text-tinta hover:bg-kraft",
        link: "text-bosque underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 text-sm",
        sm: "h-9 px-4 text-xs gap-1.5",
        lg: "h-14 px-7 text-[15px]",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
