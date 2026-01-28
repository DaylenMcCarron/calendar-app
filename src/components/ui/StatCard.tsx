"use client";

import { ReactNode } from "react";
import Link from "next/link";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  href?: string;
  color?: "pine" | "cranberry" | "gold" | "sage";
  progress?: number;
}

const accentClasses = {
  pine: "border-l-pine",
  cranberry: "border-l-cranberry",
  gold: "border-l-gold",
  sage: "border-l-sage",
};

const iconBgClasses = {
  pine: "bg-pine/10 text-pine",
  cranberry: "bg-cranberry/10 text-cranberry",
  gold: "bg-gold/10 text-gold",
  sage: "bg-sage/10 text-sage",
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  href,
  color = "pine",
  progress,
}: StatCardProps) {
  const content = (
    <div
      className={`
        bg-white rounded-2xl p-4 shadow-sm
        border-l-4 ${accentClasses[color]}
        hover:shadow-md transition-all duration-200
        ${href ? "cursor-pointer active:scale-[0.98]" : ""}
      `}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm text-slate truncate">{title}</p>
          <p className="text-2xl font-bold text-charcoal mt-1">{value}</p>
          {subtitle && (
            <p className="text-xs text-slate mt-1">{subtitle}</p>
          )}
        </div>
        {icon && (
          <div className={`p-2 rounded-xl ${iconBgClasses[color]}`}>
            {icon}
          </div>
        )}
      </div>
      
      {progress !== undefined && (
        <div className="mt-3">
          <div className="w-full h-1.5 bg-ivory rounded-full">
            <div
              className={`h-1.5 rounded-full bg-${color} transition-all duration-500`}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}
