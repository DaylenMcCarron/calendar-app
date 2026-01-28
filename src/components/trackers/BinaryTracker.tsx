"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { Button, Modal } from "@/components/ui";
import { useState, useSyncExternalStore } from "react";
import { ShieldCheck, ShieldX, AlertTriangle, Sparkles } from "lucide-react";

const emptySubscribe = () => () => {};

interface BinaryTrackerProps {
  resolutionId: string;
}

export function BinaryTracker({ resolutionId }: BinaryTrackerProps) {
  const [showModal, setShowModal] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  
  const entries = useLiveQuery(
    () => db.entries.where("resolutionId").equals(resolutionId).toArray()
  ) || [];

  const failed = entries.some((e) => e.value === 1);
  const failedEntry = entries.find((e) => e.value === 1);

  // Calculate streak (days since Jan 1, 2026 or until fail)
  const startDate = new Date(2026, 0, 1);
  const now = new Date();
  const endDate = failedEntry ? new Date(failedEntry.date) : now;
  const streakDays = Math.max(0, Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));

  const handleFail = async () => {
    await db.entries.add({
      resolutionId,
      date: new Date().toISOString().split("T")[0],
      value: 1,
      createdAt: new Date().toISOString(),
    });
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Animations */}
      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 20px rgba(46, 125, 50, 0.2); }
          50% { box-shadow: 0 0 40px rgba(46, 125, 50, 0.4); }
        }
        @keyframes pulse-glow-red {
          0%, 100% { box-shadow: 0 0 20px rgba(155, 35, 53, 0.2); }
          50% { box-shadow: 0 0 40px rgba(155, 35, 53, 0.4); }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scale-in {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-float { animation: float 3s ease-in-out infinite; }
        .animate-pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
        .animate-pulse-glow-red { animation: pulse-glow-red 2s ease-in-out infinite; }
        .animate-slide-up { animation: slide-up 0.5s ease-out forwards; }
        .animate-scale-in { animation: scale-in 0.4s ease-out forwards; }
      `}</style>

      {/* Status Card */}
      <div className={`rounded-2xl p-8 shadow-lg text-center relative overflow-hidden transition-all duration-500 ${
        mounted ? "animate-scale-in" : "opacity-0"
      } ${failed 
        ? "bg-linear-to-br from-cranberry/20 via-cranberry/10 to-cranberry/5 border-2 border-cranberry/30 animate-pulse-glow-red" 
        : "bg-linear-to-br from-pine/20 via-pine/10 to-sage/10 border-2 border-pine/30 animate-pulse-glow"
      }`}>
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-linear-to-bl from-white/20 to-transparent rounded-bl-full" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-linear-to-tr from-white/20 to-transparent rounded-tr-full" />
        
        <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 animate-float ${failed ? "bg-cranberry/20" : "bg-pine/20"}`}>
          {failed ? (
            <ShieldX className="w-12 h-12 text-cranberry" />
          ) : (
            <ShieldCheck className="w-12 h-12 text-pine" />
          )}
        </div>
        
        <h2 className={`text-2xl font-bold mb-2 ${failed ? "text-cranberry" : "text-pine"}`}>
          {failed ? "Challenge Failed 💔" : "Still Going Strong! 💪"}
        </h2>
        
        <p className="text-slate">
          {failed 
            ? `Failed on ${new Date(failedEntry!.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`
            : "You haven't broken this resolution yet!"
          }
        </p>
      </div>

      {/* Streak Counter */}
      <div className={`bg-white rounded-2xl p-6 shadow-lg border border-slate/10 transition-all duration-500 ${
        mounted ? "animate-slide-up" : "opacity-0"
      }`} style={{ animationDelay: "0.1s" }}>
        <h3 className="font-semibold text-charcoal mb-4 text-center flex items-center justify-center gap-2">
          {failed ? "Final Streak" : "Current Streak"}
          {!failed && <Sparkles className="w-4 h-4 text-gold" />}
        </h3>
        <div className="text-center">
          <p className="text-6xl font-bold text-charcoal">{streakDays}</p>
          <p className="text-slate mt-1">days</p>
        </div>
        
        {!failed && now.getFullYear() === 2026 && (
          <div className="mt-6 pt-4 border-t border-ivory">
            <p className="text-sm text-slate text-center mb-4">
              Slipped up? Be honest with yourself.
            </p>
            <Button
              variant="danger"
              onClick={() => setShowModal(true)}
              className="w-full hover:scale-[1.02] transition-transform"
            >
              <ShieldX className="w-4 h-4 mr-2" />
              I Failed This Resolution
            </Button>
          </div>
        )}
      </div>

      {/* Motivation */}
      {!failed && (
        <div className={`bg-linear-to-r from-gold/10 to-gold/5 rounded-2xl p-4 shadow-lg border border-gold/20 transition-all duration-500 ${
          mounted ? "animate-slide-up" : "opacity-0"
        }`} style={{ animationDelay: "0.2s" }}>
          <p className="text-center text-charcoal">
            🎯 Every day you don&apos;t give in makes you stronger!
          </p>
        </div>
      )}

      {/* Confirm Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Mark as Failed">
        <div className="text-center">
          <div className="w-20 h-20 bg-linear-to-br from-cranberry/20 to-cranberry/10 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <AlertTriangle className="w-10 h-10 text-cranberry" />
          </div>
          <p className="text-charcoal mb-2 font-medium text-lg">This cannot be undone!</p>
          <p className="text-sm text-slate mb-6">
            Once you mark this as failed, the resolution will be locked for the rest of 2026.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => setShowModal(false)} className="flex-1 hover:scale-[1.02] transition-transform">
              Go Back
            </Button>
            <Button variant="danger" onClick={handleFail} className="flex-1 hover:scale-[1.02] transition-transform">
              Yes, I Failed
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
