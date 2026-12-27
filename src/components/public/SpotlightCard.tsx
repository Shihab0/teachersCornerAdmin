import React, { useRef } from "react";
import { cn } from "../../lib/utils";

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  className,
  onMouseMove,
  ...rest
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
      el.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
    }
    onMouseMove?.(e);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={cn(
        "tc-spotlight-card relative rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0b1120]/90 hover:border-emerald-500/45 dark:hover:border-emerald-400/45 transition-colors duration-200",
        className
      )}
      {...rest}
    >
      <div className="tc-spotlight-overlay" aria-hidden="true" />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};
