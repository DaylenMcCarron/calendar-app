"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { getResolution } from "@/lib/resolutions";
import { YearProgress } from "@/components/dashboard";
import { ProgressRing } from "@/components/ui";
import { Settings, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  LimitedCounterConfig,
  InvestmentTrackerConfig,
  ChecklistConfig,
  NumericGoalConfig,
  ActivityListConfig,
  TimeLoggerConfig,
} from "@/lib/types";

const emptySubscribe = () => () => {};

export default function Dashboard() {
  const [showSavings, setShowSavings] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  // Fetch all data for progress calculations
  const entries = useLiveQuery(() => db.entries.toArray()) || [];
  const investments = useLiveQuery(() => db.investments.toArray()) || [];
  const checklistItems = useLiveQuery(() => db.checklistItems.toArray()) || [];
  const activityItems = useLiveQuery(() => db.activityItems.toArray()) || [];
  const subtasks = useLiveQuery(() => db.subtasks.toArray()) || [];
  const manualProgress = useLiveQuery(() => db.manualProgress.toArray()) || [];
  const recurringTasks = useLiveQuery(() => db.recurringTasks.toArray()) || [];
  const recurringCompletions = useLiveQuery(() => db.recurringTaskCompletions.toArray()) || [];
  const resolutionStatuses = useLiveQuery(() => db.resolutionStatuses.toArray()) || [];

  // Helper to get status for a resolution
  const getStatus = (resolutionId: string) => {
    const statusEntry = resolutionStatuses.find(s => s.resolutionId === resolutionId);
    return statusEntry?.status || "active";
  };

  // Get savings data
  const savingsResolution = getResolution("savings");
  const savingsConfig = savingsResolution?.config as InvestmentTrackerConfig;
  const savingsTotal = investments.filter(i => i.resolutionId === "savings").reduce((sum, i) => sum + i.currentValue, 0);
  const savingsProgress = savingsConfig ? (savingsTotal / savingsConfig.targetAmount) * 100 : 0;

  // Get followers data
  const followersResolution = getResolution("instagram");
  const followersConfig = followersResolution?.config as NumericGoalConfig;
  const followersEntries = entries.filter(e => e.resolutionId === "instagram");
  const followersCount = followersEntries.length > 0 ? followersEntries[followersEntries.length - 1].value : 0;
  const followersProgress = followersConfig ? (followersCount / followersConfig.target) * 100 : 0;

  // Get watch time data
  const watchTimeResolution = getResolution("watch-time");
  const watchTimeConfig = watchTimeResolution?.config as TimeLoggerConfig;
  const watchTimeMinutes = entries.filter(e => e.resolutionId === "watch-time").reduce((sum, e) => sum + e.value, 0);
  const watchTimeHours = watchTimeMinutes / 60;
  const watchTimeProgress = watchTimeConfig ? (watchTimeHours / watchTimeConfig.targetHours) * 100 : 0;

  // Get break habit data with new logic
  const breakHabitResolution = getResolution("break-habit");
  const breakHabitConfig = breakHabitResolution?.config as LimitedCounterConfig;
  const breakHabitEntries = entries.filter(e => e.resolutionId === "break-habit");
  const breakHabitUsed = breakHabitEntries.reduce((sum, e) => sum + e.value, 0);
  
  // Calculate break habit progress based on new logic
  const startOf2026 = new Date(2026, 0, 1);
  const now = new Date();
  const daysPassed = Math.max(1, Math.ceil((now.getTime() - startOf2026.getTime()) / (1000 * 60 * 60 * 24)));
  const cleanDays = daysPassed - breakHabitUsed;
  const cleanDaysPercent = (cleanDays / daysPassed) * 100;
  
  // Threshold calculation: allowed uses by now
  const allowedUsesByNow = (breakHabitConfig?.maxCount || 20) / 365 * daysPassed;
  const isOnTrack = breakHabitUsed <= allowedUsesByNow;
  
  // Days to recover
  let daysToRecover = 0;
  let isUnrecoverable = false;
  if (!isOnTrack) {
    // Calculate when they'll be back on track
    // uses <= (maxCount/365) * (daysPassed + daysToRecover)
    // daysToRecover = (uses * 365 / maxCount) - daysPassed
    const daysNeeded = (breakHabitUsed * 365 / (breakHabitConfig?.maxCount || 20)) - daysPassed;
    if (daysNeeded + daysPassed > 365) {
      isUnrecoverable = true;
    } else {
      daysToRecover = Math.ceil(daysNeeded);
    }
  }

  // Get dates data
  const datesConfig = getResolution("dates")?.config as ActivityListConfig;
  const datesDone = activityItems.filter(i => i.resolutionId === "dates" && i.status === "done").length;
  const datesProgress = datesConfig ? (datesDone / datesConfig.targetCount) * 100 : 0;

  // Get music theory data
  const musicConfig = getResolution("music-theory")?.config as ChecklistConfig;
  const musicCompleted = checklistItems.filter(i => i.resolutionId === "music-theory" && i.completed).length;
  const musicProgress = musicConfig ? (musicCompleted / musicConfig.items.length) * 100 : 0;

  // Get calisthenics data
  const calisthenicsProgress = manualProgress.filter(p => p.resolutionId === "calisthenics");
  const exercise1Progress = calisthenicsProgress.find(p => p.itemKey === "Exercise 1")?.progress || 0;
  const exercise2Progress = calisthenicsProgress.find(p => p.itemKey === "Exercise 2")?.progress || 0;

  // Get vocab data (weekly completion)
  const vocabTasks = recurringTasks.filter(t => t.resolutionId === "vocab");
  const getWeekStart = (date: Date) => {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - d.getDay());
    return d.toISOString().split("T")[0];
  };
  const currentWeek = getWeekStart(new Date());
  const vocabCompletedThisWeek = vocabTasks.filter(t => 
    t.id && recurringCompletions.some(c => c.taskId === t.id && getWeekStart(new Date(c.date)) === currentWeek && c.completed)
  ).length;
  const vocabProgress = vocabTasks.length > 0 ? (vocabCompletedThisWeek / vocabTasks.length) * 100 : 0;

  // Get No X data
  const noXFailed = entries.filter(e => e.resolutionId === "no-x").some(e => e.value === 1);

  return (
    <main className="min-h-screen pb-8 safe-bottom bg-pine relative overflow-hidden">
      {/* Animations */}
      <style jsx>{`
        @keyframes twinkle {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes gentlePulse {
          0%, 100% { opacity: 0.8; }
          50% { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .star { animation: twinkle 2s ease-in-out infinite; }
        .animate-slideUp { animation: slideUp 0.4s ease-out forwards; }
        .animate-scaleIn { animation: scaleIn 0.3s ease-out forwards; }
        .animate-pulse-soft { animation: gentlePulse 3s ease-in-out infinite; }
      `}</style>
      
      {/* Decorative Top Bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-cranberry via-gold to-cranberry opacity-80" />
      
      {/* Header */}
      <header className="sticky top-0 z-40 bg-pine/95 backdrop-blur-lg border-b border-gold/20">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-xl font-bold text-snow flex items-center gap-2">
              🎄 NY 2026
            </h1>
            <p className="text-xs text-snow/70">Resolution Tracker</p>
          </div>
          <Link
            href="/settings"
            className="p-2 rounded-xl hover:bg-white/10 transition-colors"
          >
            <Settings className="w-5 h-5 text-snow/80" />
          </Link>
        </div>
      </header>

      {/* Content */}
      <div className="px-4 py-4 space-y-3">
        {/* Year Progress - Always First */}
        <div className={`transition-all duration-500 ${mounted ? "animate-slideUp" : "opacity-0"}`}>
          <YearProgress />
        </div>

        {/* Three Circles Row: Savings, Followers, Watch Time */}
        <div className={`grid grid-cols-3 gap-2 transition-all duration-500 ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.1s" }}>
          {/* Savings - Pine Green */}
          <Link href="/resolution/savings" className={`rounded-2xl p-3 shadow-md text-center transition-all duration-300 border border-gold/20 ${getStatus("savings") === "completed" ? "bg-gold/20" : getStatus("savings") === "failed" ? "bg-cranberry/20" : "bg-snow/95 hover:bg-snow"}`}>
            {getStatus("savings") !== "active" ? (
              <div className="py-2">
                <p className="text-xs text-charcoal font-medium mb-1">💰 Savings</p>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStatus("savings") === "completed" ? "bg-gold text-snow" : "bg-cranberry text-snow"}`}>
                  {getStatus("savings") === "completed" ? "✅" : "❌"}
                </span>
              </div>
            ) : (
              <>
                <div className="relative inline-block">
                  <ProgressRing
                    progress={showSavings ? Math.min(100, savingsProgress) : 0}
                    size={65}
                    strokeWidth={5}
                    color="pine"
                    showPercent={false}
                  />
                  <button
                    onClick={(e) => { e.preventDefault(); setShowSavings(!showSavings); }}
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    {showSavings ? (
                      <span className="text-xs font-bold text-pine">{Math.round(savingsProgress)}%</span>
                    ) : (
                      <EyeOff className="w-4 h-4 text-slate" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-pine mt-1 font-medium">Savings</p>
              </>
            )}
          </Link>

          {/* Followers - Cranberry */}
          <Link href="/resolution/instagram" className={`rounded-2xl p-3 shadow-md text-center transition-all duration-300 border border-gold/20 ${getStatus("instagram") === "completed" ? "bg-gold/20" : getStatus("instagram") === "failed" ? "bg-cranberry/20" : "bg-snow/95 hover:bg-snow"}`}>
            {getStatus("instagram") !== "active" ? (
              <div className="py-2">
                <p className="text-xs text-charcoal font-medium mb-1">Followers</p>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStatus("instagram") === "completed" ? "bg-gold text-snow" : "bg-cranberry text-snow"}`}>
                  {getStatus("instagram") === "completed" ? "✅" : "❌"}
                </span>
              </div>
            ) : (
              <>
                <ProgressRing
                  progress={Math.min(100, followersProgress)}
                  size={65}
                  strokeWidth={5}
                  color="cranberry"
                  showPercent={false}
                />
                <p className="text-xs font-bold text-cranberry -mt-11 relative z-10">{followersCount.toLocaleString()}</p>
                <p className="text-xs text-cranberry mt-9 font-medium">Followers</p>
              </>
            )}
          </Link>

          {/* Watch Time - Gold */}
          <Link href="/resolution/watch-time" className={`rounded-2xl p-3 shadow-md text-center transition-all duration-300 border border-gold/20 ${getStatus("watch-time") === "completed" ? "bg-gold/20" : getStatus("watch-time") === "failed" ? "bg-cranberry/20" : "bg-snow/95 hover:bg-snow"}`}>
            {getStatus("watch-time") !== "active" ? (
              <div className="py-2">
                <p className="text-xs text-charcoal font-medium mb-1">Watch</p>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStatus("watch-time") === "completed" ? "bg-gold text-snow" : "bg-cranberry text-snow"}`}>
                  {getStatus("watch-time") === "completed" ? "✅" : "❌"}
                </span>
              </div>
            ) : (
              <>
                <ProgressRing
                  progress={Math.min(100, watchTimeProgress)}
                  size={65}
                  strokeWidth={5}
                  color="gold"
                  showPercent={false}
                />
                <p className="text-xs font-bold text-gold -mt-11 relative z-10">{watchTimeHours.toFixed(0)}h</p>
                <p className="text-xs text-gold mt-9 font-medium">Watch</p>
              </>
            )}
          </Link>
        </div>

        {/* Break Habit 💧 */}
        <Link href="/resolution/break-habit" className={`block rounded-2xl p-4 shadow-md transition-all duration-300 border border-gold/20 ${getStatus("break-habit") === "completed" ? "bg-gold/20" : getStatus("break-habit") === "failed" ? "bg-cranberry/20" : "bg-snow/95 hover:bg-snow"} ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.15s" }}>
          {getStatus("break-habit") !== "active" ? (
            <div className="flex items-center justify-between">
              <span className="font-medium text-charcoal">💧 Break Habit</span>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStatus("break-habit") === "completed" ? "bg-gold text-snow" : "bg-cranberry text-snow"}`}>
                {getStatus("break-habit") === "completed" ? "✅ Completed" : "❌ Failed"}
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-charcoal">💧 Break Habit</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isOnTrack ? "bg-pine/15 text-pine" : isUnrecoverable ? "bg-cranberry/15 text-cranberry" : "bg-gold/15 text-gold"}`}>
                  {isOnTrack ? "✨ On Track" : isUnrecoverable ? "💔 Unrecoverable" : `${daysToRecover}d to recover`}
                </span>
              </div>
              <div className="bg-ivory rounded-full h-2.5 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-1000 ${isOnTrack ? "bg-pine" : "bg-cranberry"}`}
                  style={{ width: `${cleanDaysPercent}%` }}
                />
              </div>
              <p className="text-xs text-slate mt-1.5">{cleanDays}/{daysPassed} clean days</p>
            </>
          )}
        </Link>

        {/* 20 Dates */}
        <Link href="/resolution/dates" className={`block rounded-2xl p-4 shadow-md transition-all duration-300 border border-gold/20 ${getStatus("dates") === "completed" ? "bg-gold/20" : getStatus("dates") === "failed" ? "bg-cranberry/20" : "bg-snow/95 hover:bg-snow"} ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.2s" }}>
          {getStatus("dates") !== "active" ? (
            <div className="flex items-center justify-between">
              <span className="font-medium text-charcoal">💕 20 Dates</span>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStatus("dates") === "completed" ? "bg-gold text-snow" : "bg-cranberry text-snow"}`}>
                {getStatus("dates") === "completed" ? "✅ Completed" : "❌ Failed"}
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-charcoal">💕 20 Dates</span>
                <span className="text-xs text-cranberry font-medium">{datesDone}/{datesConfig?.targetCount || 20}</span>
              </div>
              <div className="bg-ivory rounded-full h-2.5 overflow-hidden">
                <div 
                  className="h-full bg-cranberry rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, datesProgress)}%` }}
                />
              </div>
            </>
          )}
        </Link>

        {/* Learn Music Theory */}
        <Link href="/resolution/music-theory" className={`block rounded-2xl p-4 shadow-md transition-all duration-300 border border-gold/20 ${getStatus("music-theory") === "completed" ? "bg-gold/20" : getStatus("music-theory") === "failed" ? "bg-cranberry/20" : "bg-snow/95 hover:bg-snow"} ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.25s" }}>
          {getStatus("music-theory") !== "active" ? (
            <div className="flex items-center justify-between">
              <span className="font-medium text-charcoal">🎸 Music Theory</span>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStatus("music-theory") === "completed" ? "bg-gold text-snow" : "bg-cranberry text-snow"}`}>
                {getStatus("music-theory") === "completed" ? "✅ Completed" : "❌ Failed"}
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-charcoal">🎸 Music Theory</span>
                <span className="text-xs text-gold font-medium">{musicCompleted}/{musicConfig?.items.length || 10}</span>
              </div>
              <div className="bg-ivory rounded-full h-2.5 overflow-hidden">
                <div 
                  className="h-full bg-gold rounded-full transition-all duration-1000"
                  style={{ width: `${musicProgress}%` }}
                />
              </div>
            </>
          )}
        </Link>

        {/* Master 2 Calisthenics - Special Christmas Card */}
        <Link href="/resolution/calisthenics" className={`block rounded-2xl p-4 shadow-lg transition-all duration-300 border-2 border-gold/30 ${getStatus("calisthenics") === "completed" ? "bg-gold" : getStatus("calisthenics") === "failed" ? "bg-charcoal" : "bg-cranberry hover:bg-cranberry/95"} ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.3s" }}>
          {getStatus("calisthenics") !== "active" ? (
            <div className="flex items-center justify-between">
              <span className="font-semibold text-snow flex items-center gap-2">💪 Master 2 Calisthenics <span className="star text-gold text-sm">⭐</span></span>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStatus("calisthenics") === "completed" ? "bg-snow text-gold" : "bg-cranberry text-snow"}`}>
                {getStatus("calisthenics") === "completed" ? "✅ Completed" : "❌ Failed"}
              </span>
            </div>
          ) : (
            <>
              <p className="font-semibold text-snow mb-3 flex items-center gap-2">
                💪 Master 2 Calisthenics
                <span className="star text-gold text-sm">⭐</span>
              </p>
              <div className="flex justify-around">
                <div className="text-center">
                  <div className="relative inline-block">
                    <ProgressRing
                      progress={exercise1Progress}
                      size={70}
                      strokeWidth={5}
                      color="gold"
                      showPercent={false}
                    />
                    <span className="absolute inset-0 flex items-center justify-center text-2xl">🏋️</span>
                  </div>
                  <p className="text-xs text-snow/90 mt-1">{exercise1Progress}%</p>
                </div>
                <div className="text-center">
                  <div className="relative inline-block">
                    <ProgressRing
                      progress={exercise2Progress}
                      size={70}
                      strokeWidth={5}
                      color="gold"
                      showPercent={false}
                    />
                    <span className="absolute inset-0 flex items-center justify-center text-2xl">🤸</span>
                  </div>
                  <p className="text-xs text-snow/90 mt-1">{exercise2Progress}%</p>
                </div>
              </div>
            </>
          )}
        </Link>

        {/* Improve Vocab */}
        <Link href="/resolution/vocab" className={`block rounded-2xl p-4 shadow-md transition-all duration-300 border border-gold/20 ${getStatus("vocab") === "completed" ? "bg-gold/20" : getStatus("vocab") === "failed" ? "bg-cranberry/20" : "bg-snow/95 hover:bg-snow"} ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.35s" }}>
          {getStatus("vocab") !== "active" ? (
            <div className="flex items-center justify-between">
              <span className="font-medium text-charcoal">📚 Improve Vocab</span>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStatus("vocab") === "completed" ? "bg-gold text-snow" : "bg-cranberry text-snow"}`}>
                {getStatus("vocab") === "completed" ? "✅ Completed" : "❌ Failed"}
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-charcoal">📚 Improve Vocab</span>
                <span className="text-xs text-pine font-medium">{vocabCompletedThisWeek}/{vocabTasks.length} this week</span>
              </div>
              <div className="bg-ivory rounded-full h-2.5 overflow-hidden">
                <div 
                  className="h-full bg-pine rounded-full transition-all duration-1000"
                  style={{ width: `${vocabProgress}%` }}
                />
              </div>
            </>
          )}
        </Link>

        {/* No X 🚬 */}
        <Link href="/resolution/no-x" className={`block rounded-2xl p-4 shadow-md transition-all duration-300 border border-gold/20 ${noXFailed ? "bg-cranberry/20" : "bg-snow/95 hover:bg-snow"} ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.4s" }}>
          <div className="flex items-center justify-between">
            <span className="font-medium text-charcoal">🚬 No X</span>
            <span className={`text-xs font-bold px-2 py-1 rounded-full ${noXFailed ? "bg-cranberry text-snow" : "bg-pine text-snow"}`}>
              {noXFailed ? "❌ Failed" : "✅ Strong"}
            </span>
          </div>
        </Link>

        {/* Project Launch */}
        <Link href="/resolution/project-launch" className={`block rounded-2xl p-4 shadow-md transition-all duration-300 border border-gold/20 ${getStatus("project-launch") === "completed" ? "bg-gold/20" : getStatus("project-launch") === "failed" ? "bg-cranberry/20" : "bg-snow/95 hover:bg-snow"} ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.45s" }}>
          {getStatus("project-launch") !== "active" ? (
            <div className="flex items-center justify-between">
              <span className="font-medium text-charcoal">🚀 Launch Project</span>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStatus("project-launch") === "completed" ? "bg-gold text-snow" : "bg-cranberry text-snow"}`}>
                {getStatus("project-launch") === "completed" ? "✅ Completed" : "❌ Failed"}
              </span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-charcoal">🚀 Launch Project</span>
                <span className="text-xs text-pine font-medium">
                  {subtasks.filter(t => t.resolutionId === "project-launch" && t.completed).length}/
                  {subtasks.filter(t => t.resolutionId === "project-launch").length || 0}
                </span>
              </div>
              <div className="bg-ivory rounded-full h-2.5 overflow-hidden">
                <div 
                  className="h-full bg-pine rounded-full transition-all duration-1000"
                  style={{ width: `${subtasks.filter(t => t.resolutionId === "project-launch").length > 0 
                    ? (subtasks.filter(t => t.resolutionId === "project-launch" && t.completed).length / subtasks.filter(t => t.resolutionId === "project-launch").length) * 100 
                    : 0}%` }}
                />
              </div>
            </>
          )}
        </Link>
        
        {/* Footer decoration */}
        <div className="text-center pt-4 pb-2">
          <span className="text-snow/50 text-xs">🎄 Happy New Year 2026 🎄</span>
        </div>
      </div>
    </main>
  );
}
