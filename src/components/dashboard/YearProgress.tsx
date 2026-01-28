"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export function YearProgress() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  
  const now = new Date();
  const startOfYear = new Date(2026, 0, 1);
  const endOfYear = new Date(2026, 11, 31, 23, 59, 59);
  
  // Calculate progress
  const totalMs = endOfYear.getTime() - startOfYear.getTime();
  const elapsedMs = Math.max(0, now.getTime() - startOfYear.getTime());
  const progress = Math.min(100, (elapsedMs / totalMs) * 100);
  
  // Days remaining
  const daysRemaining = Math.max(0, Math.ceil((endOfYear.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  const daysPassed = 365 - daysRemaining;
  
  // Check if we're in 2026
  const isActive = now.getFullYear() === 2026;
  
  return (
    <div className="relative overflow-hidden rounded-2xl shadow-lg bg-cranberry border-2 border-gold/30">
      {/* Progress bar as background */}
      <div 
        className="absolute inset-0 bg-gold/25 transition-all duration-1000 ease-out"
        style={{ 
          width: mounted && isActive ? `${progress}%` : '0%',
        }}
      />
      
      {/* Content */}
      <div className="relative z-10 p-5">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h2 className="text-sm font-medium text-snow/80">
              ⭐ Year Progress
            </h2>
            <p className={`text-3xl font-bold mt-1 text-snow transition-all duration-500 ${mounted ? "opacity-100" : "opacity-0"}`}>
              {isActive ? `${progress.toFixed(1)}%` : "Not Started"}
            </p>
            <p className="text-xs text-snow/70 mt-1">
              {isActive 
                ? `Day ${daysPassed} • ${daysRemaining} left`
                : "Starts Jan 1, 2026"
              }
            </p>
          </div>
          <div className="text-4xl">
            🎅
          </div>
        </div>
      </div>
    </div>
  );
}
