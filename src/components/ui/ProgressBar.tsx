"use client";

interface ProgressBarProps {
  progress: number; // 0-100
  color?: "pine" | "cranberry" | "gold" | "sage";
  height?: "sm" | "md" | "lg";
  showLabel?: boolean;
  label?: string;
}

const colorClasses = {
  pine: "bg-pine",
  cranberry: "bg-cranberry",
  gold: "bg-gold",
  sage: "bg-sage",
};

const heightClasses = {
  sm: "h-1.5",
  md: "h-2.5",
  lg: "h-4",
};

const bgColorClasses = {
  pine: "bg-pine/20",
  cranberry: "bg-cranberry/20",
  gold: "bg-gold/20",
  sage: "bg-sage/20",
};

export function ProgressBar({
  progress,
  color = "pine",
  height = "md",
  showLabel = false,
  label,
}: ProgressBarProps) {
  return (
    <div className="w-full">
      {(showLabel || label) && (
        <div className="flex justify-between items-center mb-1">
          {label && <span className="text-sm text-slate">{label}</span>}
          {showLabel && (
            <span className="text-sm font-medium text-charcoal">
              {Math.round(progress)}%
            </span>
          )}
        </div>
      )}
      <div className={`w-full ${bgColorClasses[color]} rounded-full ${heightClasses[height]}`}>
        <div
          className={`${colorClasses[color]} ${heightClasses[height]} rounded-full transition-all duration-500 ease-out`}
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
}
