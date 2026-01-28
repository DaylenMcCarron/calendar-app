"use client";

import Link from "next/link";
import { Resolution } from "@/lib/types";
import { ProgressBar } from "@/components/ui";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import {
  Calendar,
  Ban,
  ShieldX,
  PiggyBank,
  Music,
  Instagram,
  Rocket,
  Heart,
  MessageSquare,
  Dumbbell,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Calendar,
  Ban,
  ShieldX,
  PiggyBank,
  Music,
  Instagram,
  Rocket,
  Heart,
  MessageSquare,
  Dumbbell,
  Clock,
};

interface ResolutionCardProps {
  resolution: Resolution;
  progress: number;
  quickStat?: string;
}

export function ResolutionCard({
  resolution,
  progress,
  quickStat,
}: ResolutionCardProps) {
  const Icon = iconMap[resolution.icon] || Calendar;

  const resolutionStatus = useLiveQuery(
    () => db.resolutionStatuses.where("resolutionId").equals(resolution.id).first()
  );

  const status = resolutionStatus?.status || "active";
  
  const statusColors = {
    active: "border-l-pine",
    completed: "border-l-gold",
    failed: "border-l-cranberry",
  };

  const statusBg = {
    active: "bg-pine/10 text-pine",
    completed: "bg-gold/10 text-gold",
    failed: "bg-cranberry/10 text-cranberry",
  };

  // Skip year-progress as it's shown separately
  if (resolution.type === "year-progress") return null;

  return (
    <Link href={`/resolution/${resolution.id}`}>
      <div
        className={`
          bg-white rounded-2xl p-4 shadow-sm
          border-l-4 ${statusColors[status]}
          hover:shadow-md transition-all duration-200
          active:scale-[0.98] cursor-pointer
          ${status !== "active" ? "opacity-80" : ""}
        `}
      >
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-xl ${statusBg[status]}`}>
            {status === "completed" ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : status === "failed" ? (
              <XCircle className="w-5 h-5" />
            ) : (
              <Icon className="w-5 h-5" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-charcoal truncate">
              {resolution.title}
            </h3>
            <p className="text-xs text-slate mt-0.5 truncate">
              {status === "completed" 
                ? "🎉 Completed!" 
                : status === "failed" 
                  ? "❌ Failed" 
                  : quickStat || resolution.description}
            </p>
          </div>
        </div>
        
        <div className="mt-3">
          <ProgressBar
            progress={status === "completed" ? 100 : status === "failed" ? progress : progress}
            height="sm"
            color={status === "failed" ? "cranberry" : status === "completed" ? "gold" : "pine"}
          />
        </div>
        
        <div className="flex justify-between items-center mt-2">
          <span className="text-xs text-slate">
            {status === "failed" ? "Failed" : status === "completed" ? "Complete!" : `${Math.round(progress)}%`}
          </span>
          <span className="text-xs text-pine font-medium">View →</span>
        </div>
      </div>
    </Link>
  );
}
