"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { TimeLoggerConfig } from "@/lib/types";
import { ProgressRing, Button, Input, Modal } from "@/components/ui";
import { useState, useSyncExternalStore, useMemo } from "react";
import { Plus, Clock, Calendar, Film, Timer } from "lucide-react";

const emptySubscribe = () => () => {};
const getNow = () => Date.now();
const getServerNow = () => new Date(2026, 0, 1).getTime(); // SSR fallback

interface TimeLoggerTrackerProps {
  resolutionId: string;
  config: TimeLoggerConfig;
}

export function TimeLoggerTracker({ resolutionId, config }: TimeLoggerTrackerProps) {
  const [showModal, setShowModal] = useState(false);
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const now = useSyncExternalStore(emptySubscribe, getNow, getServerNow);

  const entriesData = useLiveQuery(
    () => db.entries.where("resolutionId").equals(resolutionId).toArray()
  );
  const entries = useMemo(() => entriesData || [], [entriesData]);

  const totalMinutes = entries.reduce((sum, e) => sum + e.value, 0);
  const totalHours = totalMinutes / 60;
  const progress = (totalHours / config.targetHours) * 100;

  // Today's watch time
  const today = new Date().toISOString().split("T")[0];
  const todayEntries = entries.filter((e) => e.date === today);
  const todayMinutes = todayEntries.reduce((sum, e) => sum + e.value, 0);
  const todayHours = todayMinutes / 60;

  // Average per day (since Jan 1 2026 or first entry)
  const { avgHoursPerDay, daysToGoal, remainingHours } = useMemo(() => {
    const firstEntry = entries.length > 0 
      ? entries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0]
      : null;
    const startDate = firstEntry ? new Date(firstEntry.date) : new Date(2026, 0, 1);
    const daysSinceStart = Math.max(1, Math.ceil((now - startDate.getTime()) / (1000 * 60 * 60 * 24)));
    const avgHoursPerDay = totalHours / daysSinceStart;

    // Days until goal at current pace
    const remainingHours = Math.max(0, config.targetHours - totalHours);
    const daysToGoal = avgHoursPerDay > 0 ? Math.ceil(remainingHours / avgHoursPerDay) : Infinity;
    
    return { avgHoursPerDay, daysToGoal, remainingHours };
  }, [entries, totalHours, config.targetHours, now]);

  const handleAdd = async () => {
    const h = parseInt(hours) || 0;
    const m = parseInt(minutes) || 0;
    const totalMins = h * 60 + m;
    
    if (totalMins <= 0) return;

    await db.entries.add({
      resolutionId,
      date: selectedDate,
      value: totalMins,
      createdAt: new Date().toISOString(),
    });

    setHours("");
    setMinutes("");
    setShowModal(false);
  };

  // Group entries by date for history
  const entriesByDate = entries.reduce((acc, entry) => {
    if (!acc[entry.date]) acc[entry.date] = 0;
    acc[entry.date] += entry.value;
    return acc;
  }, {} as Record<string, number>);

  const sortedDates = Object.keys(entriesByDate).sort((a, b) => 
    new Date(b).getTime() - new Date(a).getTime()
  );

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
        .animate-slide-up { animation: slide-up 0.5s ease-out forwards; }
        .animate-scale-in { animation: scale-in 0.4s ease-out forwards; }
        .animate-pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
      `}</style>

      {/* Main Progress */}
      <div className={`bg-linear-to-br from-white via-gold/5 to-white rounded-2xl p-6 shadow-lg border border-gold/10 transition-all duration-500 ${
        mounted ? "animate-scale-in" : "opacity-0"
      } ${progress >= 100 ? "animate-pulse-glow" : ""}`}>
        <div className="flex items-center justify-center mb-4">
          <ProgressRing
            progress={Math.min(100, progress)}
            size={180}
            strokeWidth={14}
            color={progress >= 100 ? "gold" : "pine"}
          />
        </div>

        <div className="text-center">
          <p className="text-3xl font-bold text-charcoal">
            {totalHours.toFixed(1)} <span className="text-lg text-slate">/ {config.targetHours} hrs</span>
          </p>
          <p className="text-sm text-slate mt-1 flex items-center justify-center gap-1">
            <Timer className="w-4 h-4" />
            {remainingHours.toFixed(1)} hours remaining
          </p>
        </div>

        <Button onClick={() => setShowModal(true)} className="w-full mt-4 hover:scale-[1.02] transition-transform">
          <Plus className="w-4 h-4 mr-2" />
          Log Watch Time
        </Button>
      </div>

      {/* Stats */}
      <div className={`grid grid-cols-2 gap-3 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.1s" }}>
        <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate/10 hover:scale-105 transition-transform">
          <div className="flex items-center gap-2 text-slate mb-1">
            <Clock className="w-4 h-4 text-gold" />
            <span className="text-xs">Today</span>
          </div>
          <p className="text-3xl font-bold text-charcoal">
            {todayHours.toFixed(1)}h
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate/10 hover:scale-105 transition-transform">
          <div className="flex items-center gap-2 text-slate mb-1">
            <Calendar className="w-4 h-4 text-pine" />
            <span className="text-xs">Daily Avg</span>
          </div>
          <p className="text-3xl font-bold text-charcoal">
            {avgHoursPerDay.toFixed(1)}h
          </p>
        </div>
      </div>

      {/* Projection */}
      {daysToGoal !== Infinity && daysToGoal > 0 && (
        <div className={`bg-linear-to-r from-sage/10 to-sage/5 rounded-2xl p-4 border border-sage/20 shadow-lg transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.15s" }}>
          <p className="text-center text-charcoal flex items-center justify-center gap-2">
            <Film className="w-4 h-4 text-sage" />
            At your current pace, you&apos;ll reach your goal in{" "}
            <strong className="text-pine">{daysToGoal} days</strong>
          </p>
        </div>
      )}

      {/* History */}
      <div className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-slate/10 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.2s" }}>
        <h3 className="font-semibold text-charcoal p-4 border-b border-ivory bg-linear-to-r from-ivory to-white flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gold" />
          Daily Log
        </h3>
        {sortedDates.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-slate font-medium">No entries yet</p>
            <p className="text-sm text-slate-light mt-1">Start logging your watch time!</p>
          </div>
        ) : (
          <div className="divide-y divide-ivory max-h-60 overflow-y-auto">
            {sortedDates.slice(0, 14).map((date) => {
              const mins = entriesByDate[date];
              const hrs = mins / 60;
              return (
                <div key={date} className="p-4 flex justify-between items-center hover:bg-ivory/50 transition-colors">
                  <span className="text-sm text-charcoal">
                    {new Date(date).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span className="font-medium text-charcoal bg-gold/10 px-2 py-1 rounded-full text-sm">
                    {hrs.toFixed(1)} hrs
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {progress >= 100 && (
        <div className={`bg-linear-to-r from-gold/20 to-gold/10 rounded-2xl p-4 text-center border border-gold/30 shadow-lg transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.3s" }}>
          <p className="text-2xl mb-1">🎬</p>
          <p className="text-charcoal font-medium">
            600 hours achieved! That&apos;s dedication!
          </p>
        </div>
      )}

      {/* Add Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Log Watch Time">
        <div className="space-y-4">
          <Input
            label="Date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Hours"
              type="number"
              min="0"
              placeholder="0"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
            />
            <Input
              label="Minutes"
              type="number"
              min="0"
              max="59"
              placeholder="0"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
            />
          </div>

          {/* Quick buttons */}
          <div className="flex gap-2 flex-wrap">
            {[30, 60, 90, 120].map((mins) => (
              <button
                key={mins}
                onClick={() => {
                  setHours(Math.floor(mins / 60).toString());
                  setMinutes((mins % 60).toString());
                }}
                className="px-3 py-1.5 bg-ivory rounded-lg text-sm text-charcoal hover:bg-sage/20 transition-colors"
              >
                {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
              </button>
            ))}
          </div>

          <Button onClick={handleAdd} className="w-full hover:scale-[1.02] transition-transform">
            Log Time
          </Button>
        </div>
      </Modal>
    </div>
  );
}
