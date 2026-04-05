import { cn } from "@/lib/utils";
import { forwardRef } from "react";

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  glowing?: boolean;
  elevated?: boolean;
  variant?: "default" | "panel" | "nav";
}

const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, glowing = false, elevated = false, variant = "default", children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "rounded-xl transition-all duration-200",
          variant === "default" && "glass-card",
          variant === "panel" && "glass-panel",
          variant === "nav" && "glass-nav",
          elevated && "bg-[#161C24]/90",
          glowing && "hover:glow-teal hover:border-[rgba(0,229,192,0.2)]",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

GlassCard.displayName = "GlassCard";
export { GlassCard };
