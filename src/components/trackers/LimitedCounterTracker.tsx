"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { LimitedCounterConfig } from "@/lib/types";
import { ProgressRing, ProgressBar, Button, Modal } from "@/components/ui";
import { useState, useSyncExternalStore } from "react";
import { Plus, History, AlertTriangle, CheckCircle, XCircle, Snowflake } from "lucide-react";

const emptySubscribe = () => () => {};

interface LimitedCounterTrackerProps {
  resolutionId: string;
  config: LimitedCounterConfig;
}

export function LimitedCounterTracker({ resolutionId, config }: LimitedCounterTrackerProps) {
  const [showModal, setShowModal] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  
  const entries = useLiveQuery(
    () => db.entries.where("resolutionId").equals(resolutionId).toArray()
  ) || [];

  const used = entries.reduce((sum, e) => sum + e.value, 0);

  // New logic: Calculate based on clean days percentage and threshold
  const startOf2026 = new Date(2026, 0, 1);
  const now = new Date();
  
  // Days calculations
  const daysPassed = Math.max(1, Math.ceil((now.getTime() - startOf2026.getTime()) / (1000 * 60 * 60 * 24)));
  const totalDays = 365;
  const cleanDays = daysPassed - used;
  
  // Clean days percentage: X clean days out of Y days passed
  const cleanDaysPercent = (cleanDays / daysPassed) * 100;
  
  // Threshold: What % should we be at to stay on track for the year
  // If we can use 20 times in 365 days, threshold = (365 - 20) / 365 = 94.52%
  const thresholdPercent = ((totalDays - config.maxCount) / totalDays) * 100;
  
  // Are we on track?
  const isOnTrack = cleanDaysPercent >= thresholdPercent;
  
  // Calculate days to recover
  let daysToRecover = 0;
  let isUnrecoverable = false;
  
  if (!isOnTrack) {
    // We need: (cleanDays) / (daysPassed + daysToRecover) >= thresholdPercent
    // cleanDays >= thresholdPercent * (daysPassed + daysToRecover)
    // cleanDays / thresholdPercent >= daysPassed + daysToRecover
    // daysToRecover >= (cleanDays / thresholdPercent * 100) - daysPassed
    
    // Alternative: How many days until uses <= allowedUses?
    // uses <= (maxCount / 365) * (daysPassed + daysToRecover)
    // daysToRecover >= (uses * 365 / maxCount) - daysPassed
    const daysNeeded = Math.ceil((used * totalDays / config.maxCount) - daysPassed);
    
    if (daysPassed + daysNeeded > totalDays || used > config.maxCount) {
      isUnrecoverable = true;
    } else {
      daysToRecover = Math.max(0, daysNeeded);
    }
  }

  const handleAddUsage = async () => {
    await db.entries.add({
      resolutionId,
      date: new Date().toISOString().split("T")[0],
      value: 1,
      createdAt: new Date().toISOString(),
    });
    setShowModal(false);
  };

  return (
    <div className="space-y-6 min-h-screen">
      {/* Animated Holiday Background */}
      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); opacity: 0.6; }
          50% { transform: translateY(-20px) rotate(180deg); opacity: 1; }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 20px rgba(155, 35, 53, 0.3); }
          50% { box-shadow: 0 0 40px rgba(155, 35, 53, 0.6); }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scale-in {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        .animate-float { animation: float 6s ease-in-out infinite; }
        .animate-float-delayed { animation: float 6s ease-in-out infinite 2s; }
        .animate-float-slow { animation: float 8s ease-in-out infinite 1s; }
        .animate-pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
        .animate-slide-up { animation: slide-up 0.5s ease-out forwards; }
        .animate-scale-in { animation: scale-in 0.4s ease-out forwards; }
        .animate-shimmer {
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
          background-size: 200% 100%;
          animation: shimmer 2s infinite;
        }
      `}</style>

      {/* Floating Snowflakes Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-10 left-10 text-cranberry/20 animate-float">
          <Snowflake className="w-8 h-8" />
        </div>
        <div className="absolute top-20 right-20 text-cranberry/15 animate-float-delayed">
          <Snowflake className="w-6 h-6" />
        </div>
        <div className="absolute bottom-40 left-1/4 text-cranberry/10 animate-float-slow">
          <Snowflake className="w-10 h-10" />
        </div>
        <div className="absolute top-1/3 right-10 text-gold/20 animate-float">
          <Snowflake className="w-5 h-5" />
        </div>
      </div>

      {/* Main Status Card - Holiday Red Theme */}
      <div 
        className={`rounded-2xl p-6 shadow-lg relative overflow-hidden transition-all duration-500 ${
          mounted ? "animate-scale-in" : "opacity-0"
        } ${
          isOnTrack 
            ? "bg-linear-to-br from-pine/20 via-pine/10 to-sage/20 border-2 border-pine/30" 
            : isUnrecoverable 
              ? "bg-linear-to-br from-cranberry/30 via-cranberry/20 to-cranberry/10 border-2 border-cranberry/40 animate-pulse-glow" 
              : "bg-linear-to-br from-gold/20 via-gold/10 to-ivory border-2 border-gold/30"
        }`}
      >
        {/* Decorative corner elements */}
        <div className="absolute top-0 right-0 w-20 h-20 bg-linear-to-bl from-white/10 to-transparent rounded-bl-full" />
        <div className="absolute bottom-0 left-0 w-16 h-16 bg-linear-to-tr from-white/10 to-transparent rounded-tr-full" />
        
        <div className="flex items-center justify-center mb-4 relative">
          <div className={`absolute inset-0 rounded-full blur-2xl transition-all duration-700 ${
            isOnTrack ? "bg-pine/20" : isUnrecoverable ? "bg-cranberry/30" : "bg-gold/20"
          }`} />
          <ProgressRing
            progress={cleanDaysPercent}
            size={160}
            strokeWidth={12}
            color={isOnTrack ? "pine" : isUnrecoverable ? "cranberry" : "gold"}
          />
        </div>
        
        <div className="text-center relative">
          <div className={`flex items-center justify-center gap-2 mb-2 transition-all duration-300 ${
            mounted ? "animate-slide-up" : "opacity-0"
          }`} style={{ animationDelay: "0.2s" }}>
            {isOnTrack ? (
              <CheckCircle className="w-6 h-6 text-pine animate-bounce" />
            ) : isUnrecoverable ? (
              <XCircle className="w-6 h-6 text-cranberry animate-pulse" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-gold animate-pulse" />
            )}
            <span className={`text-xl font-bold ${isOnTrack ? "text-pine" : isUnrecoverable ? "text-cranberry" : "text-gold"}`}>
              {isOnTrack ? "On Track! 🎄" : isUnrecoverable ? "Unrecoverable 💔" : "Needs Recovery ⚠️"}
            </span>
          </div>
          
          <p className="text-charcoal">
            <span className="text-2xl font-bold">{cleanDays}</span>
            <span className="text-slate">/{daysPassed} clean days</span>
          </p>
          
          {!isOnTrack && !isUnrecoverable && (
            <div className="mt-3 inline-block bg-gold/20 px-4 py-2 rounded-full animate-pulse">
              <p className="text-sm text-gold font-medium">
                🔄 {daysToRecover} days until back on track
              </p>
            </div>
          )}
          
          {isUnrecoverable && (
            <div className="mt-3 inline-block bg-cranberry/20 px-4 py-2 rounded-full">
              <p className="text-sm text-cranberry font-medium">
                Goal cannot be achieved this year
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Threshold Comparison - with shimmer effect */}
      <div className={`bg-linear-to-r from-ivory via-white to-ivory rounded-2xl p-4 shadow-lg border border-cranberry/10 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.3s" }}>
        <h3 className="font-semibold text-charcoal mb-3 flex items-center gap-2">
          <span className="text-cranberry">📊</span> Progress vs Threshold
        </h3>
        
        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-slate">Your Clean Rate</span>
              <span className={`font-medium ${isOnTrack ? "text-pine" : "text-cranberry"}`}>
                {cleanDaysPercent.toFixed(1)}%
              </span>
            </div>
            <ProgressBar
              progress={cleanDaysPercent}
              color={isOnTrack ? "pine" : "cranberry"}
              height="md"
            />
          </div>
          
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-slate">Required Threshold</span>
              <span className="font-medium text-charcoal">{thresholdPercent.toFixed(1)}%</span>
            </div>
            <ProgressBar
              progress={thresholdPercent}
              color="sage"
              height="md"
            />
          </div>
        </div>
        
        <p className="text-xs text-slate mt-3 text-center">
          🎯 Stay above {thresholdPercent.toFixed(1)}% to complete the year with max {config.maxCount} uses
        </p>
      </div>

      {/* Stats Grid - Holiday styled */}
      <div className={`grid grid-cols-3 gap-3 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.4s" }}>
        <div className="bg-linear-to-br from-cranberry/20 to-cranberry/10 rounded-xl p-3 shadow-md text-center border border-cranberry/20 hover:scale-105 transition-transform duration-300">
          <p className="text-2xl font-bold text-cranberry">{used}</p>
          <p className="text-xs text-cranberry/70">💧 Used</p>
        </div>
        <div className="bg-linear-to-br from-pine/20 to-pine/10 rounded-xl p-3 shadow-md text-center border border-pine/20 hover:scale-105 transition-transform duration-300">
          <p className="text-2xl font-bold text-pine">{Math.max(0, config.maxCount - used)}</p>
          <p className="text-xs text-pine/70">✨ Remaining</p>
        </div>
        <div className="bg-linear-to-br from-gold/20 to-gold/10 rounded-xl p-3 shadow-md text-center border border-gold/20 hover:scale-105 transition-transform duration-300">
          <p className="text-2xl font-bold text-charcoal">{daysPassed}</p>
          <p className="text-xs text-gold/70">📅 Days In</p>
        </div>
      </div>

      {/* Log Button - with holiday animation */}
      {!isUnrecoverable && used < config.maxCount && (
        <Button
          onClick={() => setShowModal(true)}
          className={`w-full transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] ${
            mounted ? "animate-slide-up" : "opacity-0"
          }`}
          style={{ animationDelay: "0.5s" }}
          variant={isOnTrack ? "primary" : "danger"}
        >
          <Plus className="w-4 h-4 mr-2" />
          Log Usage 💧
        </Button>
      )}

      {/* History - Holiday themed */}
      <div className={`bg-linear-to-br from-ivory via-white to-snow rounded-2xl p-4 shadow-lg border border-cranberry/10 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.6s" }}>
        <h3 className="font-semibold text-charcoal mb-3 flex items-center gap-2">
          <History className="w-4 h-4 text-cranberry" />
          <span>Usage History</span>
          <span className="text-cranberry/50">🎄</span>
        </h3>
        {entries.length === 0 ? (
          <div className="text-center py-6">
            <div className="text-4xl mb-2">🎉</div>
            <p className="text-pine font-medium">No usage recorded yet!</p>
            <p className="text-slate text-sm">Keep it up! 💪</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {entries
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map((entry, idx) => (
                <div 
                  key={entry.id || idx} 
                  className="flex justify-between items-center py-2 px-3 rounded-lg bg-cranberry/5 hover:bg-cranberry/10 transition-colors duration-200 border-l-4 border-cranberry/30"
                  style={{ animationDelay: `${0.7 + idx * 0.1}s` }}
                >
                  <span className="text-sm text-charcoal">
                    {new Date(entry.date).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <span className="text-xs bg-cranberry/20 text-cranberry px-2 py-1 rounded-full font-medium">
                    💧 used
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Confirm Modal - Holiday themed */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Log Usage 💧">
        <div className="text-center">
          <div className="w-20 h-20 bg-linear-to-br from-cranberry/20 to-cranberry/10 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse shadow-lg">
            <span className="text-4xl">💧</span>
          </div>
          <p className="text-charcoal mb-2 text-lg">Are you sure?</p>
          <p className="text-sm text-slate mb-4">
            You&apos;ll have <strong className="text-cranberry">{Math.max(0, config.maxCount - used - 1)}</strong> uses remaining.
          </p>
          {!isOnTrack && (
            <div className="bg-cranberry/10 border border-cranberry/20 rounded-lg p-3 mb-4">
              <p className="text-sm text-cranberry">
                ⚠️ This will add ~{Math.ceil(365/config.maxCount)} more days to recovery!
              </p>
            </div>
          )}
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setShowModal(false)} className="flex-1 hover:scale-[1.02] transition-transform">
              Cancel
            </Button>
            <Button variant="danger" onClick={handleAddUsage} className="flex-1 hover:scale-[1.02] transition-transform">
              Yes, Log It
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
