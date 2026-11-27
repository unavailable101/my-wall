import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn("block w-full rounded-[3px] border border-input bg-background px-3 py-2.5 text-base leading-6 text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-1 focus-visible:outline-ring disabled:opacity-60 sm:text-sm", className)}
      {...props}
    />
  );
}
