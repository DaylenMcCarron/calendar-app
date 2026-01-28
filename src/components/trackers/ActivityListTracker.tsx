"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { ActivityListConfig, ActivityItem } from "@/lib/types";
import { ProgressBar, Button, Input, Modal } from "@/components/ui";
import { useState, useSyncExternalStore } from "react";
import { Plus, Check, X, Clock, Heart } from "lucide-react";

const emptySubscribe = () => () => {};

interface ActivityListTrackerProps {
  resolutionId: string;
  config: ActivityListConfig;
}

export function ActivityListTracker({ resolutionId, config }: ActivityListTrackerProps) {
  const [showModal, setShowModal] = useState(false);
  const [newItem, setNewItem] = useState("");
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const activities = useLiveQuery(
    () => db.activityItems.where("resolutionId").equals(resolutionId).toArray()
  ) || [];

  const doneCount = activities.filter((a) => a.status === "done").length;
  const failedCount = activities.filter((a) => a.status === "failed").length;
  const pendingCount = activities.filter((a) => a.status === "pending").length;
  const progress = (doneCount / config.targetCount) * 100;

  const handleAdd = async () => {
    if (!newItem.trim()) return;

    await db.activityItems.add({
      resolutionId,
      title: newItem.trim(),
      status: "pending",
      createdAt: new Date().toISOString(),
    });

    setNewItem("");
    setShowModal(false);
  };

  const updateStatus = async (item: ActivityItem, status: "done" | "failed") => {
    if (!item.id) return;
    await db.activityItems.update(item.id, {
      status,
      completedAt: new Date().toISOString(),
    });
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
        @keyframes pulse-love {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
        .animate-slide-up { animation: slide-up 0.5s ease-out forwards; }
        .animate-scale-in { animation: scale-in 0.4s ease-out forwards; }
        .animate-pulse-love { animation: pulse-love 2s ease-in-out infinite; }
      `}</style>

      {/* Progress Summary */}
      <div className={`bg-linear-to-br from-white via-cranberry/5 to-white rounded-2xl p-6 shadow-lg border border-cranberry/10 transition-all duration-500 ${
        mounted ? "animate-scale-in" : "opacity-0"
      }`}>
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 mb-2">
            <Heart className="w-6 h-6 text-cranberry animate-pulse-love" />
            <p className="text-5xl font-bold text-charcoal">{doneCount}<span className="text-2xl text-slate">/{config.targetCount}</span></p>
          </div>
          <p className="text-sm text-slate">Dates Completed</p>
        </div>
        <ProgressBar
          progress={Math.min(100, progress)}
          color={progress >= 100 ? "gold" : "cranberry"}
          height="lg"
          showLabel
        />

        <div className="grid grid-cols-3 gap-2 mt-4">
          <div className="bg-pine/10 rounded-xl p-2 text-center border border-pine/20 hover:scale-105 transition-transform">
            <p className="text-xl font-bold text-pine">{doneCount}</p>
            <p className="text-xs text-slate">Done</p>
          </div>
          <div className="bg-ivory rounded-xl p-2 text-center border border-slate/20 hover:scale-105 transition-transform">
            <p className="text-xl font-bold text-charcoal">{pendingCount}</p>
            <p className="text-xs text-slate">Planned</p>
          </div>
          <div className="bg-cranberry/10 rounded-xl p-2 text-center border border-cranberry/20 hover:scale-105 transition-transform">
            <p className="text-xl font-bold text-cranberry">{failedCount}</p>
            <p className="text-xs text-slate">Failed</p>
          </div>
        </div>

        <Button onClick={() => setShowModal(true)} className="w-full mt-4 hover:scale-[1.02] transition-transform">
          <Plus className="w-4 h-4 mr-2" />
          Add Date Idea
        </Button>
      </div>

      {/* Pending Items */}
      {pendingCount > 0 && (
        <div className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-slate/10 transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.1s" }}>
          <h3 className="font-semibold text-charcoal p-4 border-b border-ivory bg-linear-to-r from-ivory to-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-gold" />
            Planned Dates
          </h3>
          <div className="divide-y divide-ivory">
            {activities
              .filter((a) => a.status === "pending")
              .map((item) => (
                <div key={item.id} className="p-4 flex items-center gap-3 hover:bg-cranberry/5 transition-colors">
                  <span className="flex-1 text-charcoal">{item.title}</span>
                  <button
                    onClick={() => updateStatus(item, "done")}
                    className="p-2 bg-pine/10 hover:bg-pine/20 hover:scale-110 rounded-lg transition-all"
                  >
                    <Check className="w-5 h-5 text-pine" />
                  </button>
                  <button
                    onClick={() => updateStatus(item, "failed")}
                    className="p-2 bg-cranberry/10 hover:bg-cranberry/20 hover:scale-110 rounded-lg transition-all"
                  >
                    <X className="w-5 h-5 text-cranberry" />
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Completed Items */}
      {doneCount > 0 && (
        <div className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-slate/10 transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.2s" }}>
          <h3 className="font-semibold text-charcoal p-4 border-b border-ivory bg-linear-to-r from-pine/10 to-white flex items-center gap-2">
            <Check className="w-4 h-4 text-pine" />
            Completed ({doneCount})
          </h3>
          <div className="divide-y divide-ivory">
            {activities
              .filter((a) => a.status === "done")
              .map((item) => (
                <div key={item.id} className="p-4 flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-pine flex items-center justify-center">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                  <span className="flex-1 text-slate line-through">{item.title}</span>
                  <span className="text-xs text-slate bg-ivory px-2 py-1 rounded-full">
                    {item.completedAt && new Date(item.completedAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Failed Items */}
      {failedCount > 0 && (
        <div className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-slate/10 transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.3s" }}>
          <h3 className="font-semibold text-charcoal p-4 border-b border-ivory bg-linear-to-r from-cranberry/10 to-white flex items-center gap-2">
            <X className="w-4 h-4 text-cranberry" />
            Didn&apos;t Work Out ({failedCount})
          </h3>
          <div className="divide-y divide-ivory">
            {activities
              .filter((a) => a.status === "failed")
              .map((item) => (
                <div key={item.id} className="p-4 flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-cranberry flex items-center justify-center">
                    <X className="w-4 h-4 text-white" />
                  </div>
                  <span className="flex-1 text-slate line-through">{item.title}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {activities.length === 0 && (
        <div className={`bg-white rounded-2xl p-8 shadow-lg text-center border border-slate/10 transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.1s" }}>
          <p className="text-4xl mb-2">💕</p>
          <p className="text-slate font-medium">No date ideas yet</p>
          <p className="text-sm text-slate-light mt-1">Start planning your perfect dates!</p>
        </div>
      )}

      {/* Add Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Date Idea">
        <div className="space-y-4">
          <Input
            label="Date Idea"
            placeholder="e.g., Picnic at the park"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <Button onClick={handleAdd} className="w-full hover:scale-[1.02] transition-transform">
            Add to Plan
          </Button>
        </div>
      </Modal>
    </div>
  );
}
