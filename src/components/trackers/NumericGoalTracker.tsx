"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { NumericGoalConfig } from "@/lib/types";
import { ProgressRing, Button, Input, Modal } from "@/components/ui";
import { useState, useSyncExternalStore } from "react";
import { Pencil, TrendingUp, History, Target, Sparkles } from "lucide-react";

const emptySubscribe = () => () => {};

interface NumericGoalTrackerProps {
  resolutionId: string;
  config: NumericGoalConfig;
}

export function NumericGoalTracker({ resolutionId, config }: NumericGoalTrackerProps) {
  const [showModal, setShowModal] = useState(false);
  const [newValue, setNewValue] = useState("");
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const entries = useLiveQuery(
    () => db.entries.where("resolutionId").equals(resolutionId).toArray()
  ) || [];

  const sortedEntries = [...entries].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const currentValue = sortedEntries.length > 0 ? sortedEntries[0].value : 0;
  const previousValue = sortedEntries.length > 1 ? sortedEntries[1].value : 0;
  const progress = (currentValue / config.target) * 100;
  const gain = currentValue - previousValue;

  const handleUpdate = async () => {
    const value = parseInt(newValue);
    if (isNaN(value)) return;

    await db.entries.add({
      resolutionId,
      date: new Date().toISOString().split("T")[0],
      value,
      createdAt: new Date().toISOString(),
    });

    setNewValue("");
    setShowModal(false);
  };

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
      <div className={`bg-linear-to-br from-white via-ivory to-white rounded-2xl p-6 shadow-lg border border-pine/10 transition-all duration-500 ${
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
            {currentValue.toLocaleString()} <span className="text-lg text-slate">/ {config.target.toLocaleString()}</span>
          </p>
          <p className="text-sm text-slate">{config.unit}</p>
          
          {gain !== 0 && (
            <div className={`inline-flex items-center gap-1 mt-2 px-3 py-1 rounded-full ${gain > 0 ? "bg-pine/10 text-pine" : "bg-cranberry/10 text-cranberry"}`}>
              <TrendingUp className={`w-4 h-4 ${gain < 0 ? "rotate-180" : ""}`} />
              <span className="text-sm font-medium">
                {gain > 0 ? "+" : ""}{gain.toLocaleString()} since last update
              </span>
            </div>
          )}
        </div>

        <Button onClick={() => setShowModal(true)} className="w-full mt-4 hover:scale-[1.02] transition-transform">
          <Pencil className="w-4 h-4 mr-2" />
          Update Count
        </Button>
      </div>

      {/* Milestones */}
      <div className={`bg-white rounded-2xl p-4 shadow-lg border border-slate/10 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.1s" }}>
        <h3 className="font-semibold text-charcoal mb-3 flex items-center gap-2">
          <Target className="w-4 h-4 text-gold" />
          Milestones
        </h3>
        <div className="space-y-2">
          {[1000, 2500, 5000].map((milestone) => (
            <div key={milestone} className={`flex items-center gap-3 p-2 rounded-lg transition-all duration-300 ${
              currentValue >= milestone ? "bg-gold/10" : "hover:bg-ivory"
            }`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${
                currentValue >= milestone ? "bg-gold text-white scale-110" : "bg-ivory border border-slate/20"
              }`}>
                {currentValue >= milestone && <span className="text-xs">✓</span>}
              </div>
              <span className={`transition-colors duration-300 ${currentValue >= milestone ? "text-charcoal font-medium" : "text-slate"}`}>
                {milestone.toLocaleString()} {config.unit}
              </span>
              {currentValue >= milestone && <Sparkles className="w-4 h-4 text-gold ml-auto" />}
            </div>
          ))}
        </div>
      </div>

      {/* History */}
      <div className={`bg-white rounded-2xl p-4 shadow-lg border border-slate/10 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.2s" }}>
        <h3 className="font-semibold text-charcoal mb-3 flex items-center gap-2">
          <History className="w-4 h-4 text-pine" />
          Update History
        </h3>
        {sortedEntries.length === 0 ? (
          <p className="text-slate text-sm text-center py-4">No updates yet</p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {sortedEntries.slice(0, 10).map((entry, idx) => (
              <div key={entry.id || idx} className="flex justify-between items-center py-2 px-3 rounded-lg hover:bg-ivory transition-colors border-l-4 border-pine/30">
                <span className="text-sm text-slate">
                  {new Date(entry.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span className="font-medium text-charcoal">
                  {entry.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Update Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Update Follower Count">
        <div className="space-y-4">
          <Input
            label={`Current ${config.unit}`}
            type="number"
            placeholder={`Enter current ${config.unit}`}
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
          />
          <Button onClick={handleUpdate} className="w-full hover:scale-[1.02] transition-transform">
            Save Update
          </Button>
        </div>
      </Modal>
    </div>
  );
}
