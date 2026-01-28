"use client";

interface ProgressRingProps {
  progress: number; // 0-100
  size?: number;
  strokeWidth?: number;
  color?: "pine" | "cranberry" | "gold" | "sage";
  showPercent?: boolean;
  label?: string;
}

const colorClasses = {
  pine: "stroke-pine",
  cranberry: "stroke-cranberry",
  gold: "stroke-gold",
  sage: "stroke-sage",
};

export function ProgressRing({
  progress,
  size = 120,
  strokeWidth = 8,
  color = "pine",
  showPercent = true,
  label,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
          className="stroke-ivory"
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          className={`${colorClasses[color]} transition-all duration-500 ease-out`}
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: offset,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {showPercent && (
          <span className="text-2xl font-bold text-charcoal">
            {Math.round(progress)}%
          </span>
        )}
        {label && (
          <span className="text-xs text-slate mt-1">{label}</span>
        )}
      </div>
    </div>
  );
}
