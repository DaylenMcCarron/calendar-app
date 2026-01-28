"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { ManualProgressConfig } from "@/lib/types";
import { ProgressRing } from "@/components/ui";
import { useRef, useCallback, useSyncExternalStore, useMemo, useEffect } from "react";
import { Minus, Plus, Dumbbell, Trophy } from "lucide-react";

const emptySubscribe = () => () => {};

interface ManualProgressTrackerProps {
  resolutionId: string;
  config: ManualProgressConfig;
}

export function ManualProgressTracker({ resolutionId, config }: ManualProgressTrackerProps) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const speedRef = useRef(200);

  const progressItemsData = useLiveQuery(
    () => db.manualProgress.where("resolutionId").equals(resolutionId).toArray()
  );
  const progressItems = useMemo(() => progressItemsData || [], [progressItemsData]);

  const getProgress = (itemKey: string) => {
    const item = progressItems.find((p) => p.itemKey === itemKey);
    return item?.progress || 0;
  };

  const totalProgress = config.items.reduce((sum, item) => sum + getProgress(item), 0);
  const avgProgress = config.items.length > 0 ? totalProgress / config.items.length : 0;

  const updateProgress = useCallback(async (itemKey: string, delta: number) => {
    const existing = progressItems.find((p) => p.itemKey === itemKey);
    const currentValue = existing?.progress || 0;
    const newValue = Math.max(0, Math.min(100, currentValue + delta));

    if (existing?.id) {
      await db.manualProgress.update(existing.id, {
        progress: newValue,
        updatedAt: new Date().toISOString(),
      });
    } else {
      await db.manualProgress.add({
        resolutionId,
        itemKey,
        progress: newValue,
        updatedAt: new Date().toISOString(),
      });
    }
  }, [progressItems, resolutionId]);

  const startHold = (itemKey: string, delta: number) => {
    // First update immediately
    updateProgress(itemKey, delta);
    
    // Start with delay before repeating
    const startRepeating = () => {
      speedRef.current = 150; // Initial repeat speed
      
      const repeat = () => {
        updateProgress(itemKey, delta);
        // Accelerate over time
        if (speedRef.current > 30) {
          speedRef.current = Math.max(30, speedRef.current - 15);
        }
        intervalRef.current = setTimeout(repeat, speedRef.current);
      };
      
      intervalRef.current = setTimeout(repeat, speedRef.current);
    };
    
    // Wait 300ms before starting to repeat
    intervalRef.current = setTimeout(startRepeating, 300);
  };

  const stopHold = () => {
    if (intervalRef.current) {
      clearTimeout(intervalRef.current);
      intervalRef.current = null;
    }
    speedRef.current = 150;
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearTimeout(intervalRef.current);
      }
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Animations */}
      <style jsx>{`
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scale-in {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 20px rgba(46, 125, 50, 0.2); }
          50% { box-shadow: 0 0 40px rgba(46, 125, 50, 0.4); }
        }
        @keyframes muscle-flex {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1) rotate(-5deg); }
        }
        .animate-slide-up { animation: slide-up 0.5s ease-out forwards; }
        .animate-scale-in { animation: scale-in 0.4s ease-out forwards; }
        .animate-pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
        .animate-muscle { animation: muscle-flex 2s ease-in-out infinite; }
      `}</style>

      {/* Overall Progress */}
      <div className={`bg-linear-to-br from-white via-cranberry/5 to-white rounded-2xl p-6 shadow-lg border border-cranberry/10 transition-all duration-500 ${
        mounted ? "animate-scale-in" : "opacity-0"
      } ${avgProgress >= 100 ? "animate-pulse-glow" : ""}`}>
        <div className="flex items-center justify-center mb-4">
          <ProgressRing
            progress={avgProgress}
            size={160}
            strokeWidth={14}
            color={avgProgress >= 100 ? "gold" : "cranberry"}
            label="Average"
          />
        </div>
        <p className="text-center text-slate flex items-center justify-center gap-2">
          <Dumbbell className="w-4 h-4 animate-muscle" />
          Master both exercises to complete this goal
        </p>
      </div>

      {/* Individual Exercises */}
      <div className="space-y-4">
        {config.items.map((item, idx) => {
          const progress = getProgress(item);
          const itemName = progressItems.find((p) => p.itemKey === item)?.itemKey || item;
          
          return (
            <div 
              key={idx} 
              className={`bg-white rounded-2xl p-4 shadow-lg border border-slate/10 hover:shadow-xl transition-all duration-300 ${
                mounted ? "animate-slide-up" : "opacity-0"
              }`}
              style={{ animationDelay: `${0.1 + idx * 0.1}s` }}
            >
              <div className="flex items-center gap-4">
                <ProgressRing
                  progress={progress}
                  size={80}
                  strokeWidth={8}
                  color={progress >= 100 ? "gold" : progress >= 50 ? "sage" : "pine"}
                />
                <div className="flex-1">
                  <h3 className="font-semibold text-charcoal flex items-center gap-2">
                    {itemName}
                    {progress >= 100 && <Trophy className="w-4 h-4 text-gold" />}
                  </h3>
                  <p className="text-sm text-slate mt-1">
                    {progress >= 100 
                      ? "Mastered! 💪" 
                      : progress >= 75 
                        ? "Almost there! 🔥" 
                        : progress >= 50 
                          ? "Halfway done 💫"
                          : "Keep practicing 🎯"
                    }
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="flex justify-between text-xs text-slate mb-1">
                  <span>Progress</span>
                  <span className={`font-medium ${progress >= 100 ? "text-gold" : "text-charcoal"}`}>{progress}%</span>
                </div>
                <div className={`w-full h-2.5 rounded-full overflow-hidden ${
                  progress >= 100 ? "bg-gold/20" : progress >= 50 ? "bg-sage/20" : "bg-pine/20"
                }`}>
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      progress >= 100 ? "bg-gold" : progress >= 50 ? "bg-sage" : "bg-pine"
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* +/- Buttons */}
              <div className="flex items-center justify-center gap-4 mt-4">
                <button
                  onMouseDown={() => startHold(item, -1)}
                  onMouseUp={stopHold}
                  onMouseLeave={stopHold}
                  onTouchStart={() => startHold(item, -1)}
                  onTouchEnd={stopHold}
                  disabled={progress <= 0}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 ${
                    progress <= 0 
                      ? "bg-slate/10 text-slate/30 cursor-not-allowed" 
                      : "bg-cranberry/10 text-cranberry hover:bg-cranberry/20 hover:scale-110 active:scale-95"
                  }`}
                >
                  <Minus className="w-6 h-6" />
                </button>
                <div className="text-3xl font-bold text-charcoal w-20 text-center">
                  {progress}%
                </div>
                <button
                  onMouseDown={() => startHold(item, 1)}
                  onMouseUp={stopHold}
                  onMouseLeave={stopHold}
                  onTouchStart={() => startHold(item, 1)}
                  onTouchEnd={stopHold}
                  disabled={progress >= 100}
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-200 ${
                    progress >= 100 
                      ? "bg-slate/10 text-slate/30 cursor-not-allowed" 
                      : "bg-pine/10 text-pine hover:bg-pine/20 hover:scale-110 active:scale-95"
                  }`}
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>
              <p className="text-xs text-slate text-center mt-2">Tap or hold to adjust</p>
            </div>
          );
        })}
      </div>

      {avgProgress >= 100 && (
        <div className={`bg-linear-to-r from-gold/20 to-gold/10 rounded-2xl p-4 text-center border border-gold/30 shadow-lg transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.3s" }}>
          <p className="text-2xl mb-1">🏆</p>
          <p className="text-charcoal font-medium">
            Both exercises mastered! You&apos;re a beast!
          </p>
        </div>
      )}
    </div>
  );
}
