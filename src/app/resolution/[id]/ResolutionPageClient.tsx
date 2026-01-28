"use client";

import { useParams, useRouter } from "next/navigation";
import { getResolution } from "@/lib/resolutions";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import {
  LimitedCounterConfig,
  InvestmentTrackerConfig,
  ChecklistConfig,
  NumericGoalConfig,
  ActivityListConfig,
  ManualProgressConfig,
  TimeLoggerConfig,
} from "@/lib/types";
import {
  LimitedCounterTracker,
  BinaryTracker,
  InvestmentTracker,
  ChecklistTracker,
  NumericGoalTracker,
  SubtaskManager,
  ActivityListTracker,
  RecurringTasksTracker,
  ManualProgressTracker,
  TimeLoggerTracker,
} from "@/components/trackers";
import { Button, Modal } from "@/components/ui";
import { ArrowLeft, Bell, CheckCircle2, XCircle } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export default function ResolutionPageClient() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showFailModal, setShowFailModal] = useState(false);

  const resolution = getResolution(id);

  const resolutionStatus = useLiveQuery(
    () => db.resolutionStatuses.where("resolutionId").equals(id).first()
  );

  const handleMarkComplete = async () => {
    const existing = await db.resolutionStatuses.where("resolutionId").equals(id).first();
    if (existing?.id) {
      await db.resolutionStatuses.update(existing.id, {
        status: "completed",
        completedAt: new Date().toISOString(),
      });
    } else {
      await db.resolutionStatuses.add({
        resolutionId: id,
        status: "completed",
        completedAt: new Date().toISOString(),
      });
    }
    setShowCompleteModal(false);
  };

  const handleMarkFailed = async () => {
    const existing = await db.resolutionStatuses.where("resolutionId").equals(id).first();
    if (existing?.id) {
      await db.resolutionStatuses.update(existing.id, {
        status: "failed",
        completedAt: new Date().toISOString(),
      });
    } else {
      await db.resolutionStatuses.add({
        resolutionId: id,
        status: "failed",
        completedAt: new Date().toISOString(),
      });
    }
    setShowFailModal(false);
  };

  const handleResetStatus = async () => {
    const existing = await db.resolutionStatuses.where("resolutionId").equals(id).first();
    if (existing?.id) {
      await db.resolutionStatuses.delete(existing.id);
    }
  };

  if (!resolution) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-2xl font-bold text-charcoal mb-2">Not Found</p>
          <p className="text-slate mb-4">This resolution doesn&apos;t exist</p>
          <Link href="/" className="text-pine font-medium">
            Go back home
          </Link>
        </div>
      </div>
    );
  }

  const renderTracker = () => {
    switch (resolution.type) {
      case "limited-counter":
        return (
          <LimitedCounterTracker
            resolutionId={id}
            config={resolution.config as LimitedCounterConfig}
          />
        );
      case "binary-tracker":
        return <BinaryTracker resolutionId={id} />;
      case "investment-tracker":
        return (
          <InvestmentTracker
            resolutionId={id}
            config={resolution.config as InvestmentTrackerConfig}
          />
        );
      case "checklist":
        return (
          <ChecklistTracker
            resolutionId={id}
            config={resolution.config as ChecklistConfig}
          />
        );
      case "numeric-goal":
        return (
          <NumericGoalTracker
            resolutionId={id}
            config={resolution.config as NumericGoalConfig}
          />
        );
      case "subtask-manager":
        return <SubtaskManager resolutionId={id} />;
      case "activity-list":
        return (
          <ActivityListTracker
            resolutionId={id}
            config={resolution.config as ActivityListConfig}
          />
        );
      case "recurring-tasks":
        return (
          <RecurringTasksTracker
            resolutionId={id}
          />
        );
      case "manual-progress":
        return (
          <ManualProgressTracker
            resolutionId={id}
            config={resolution.config as ManualProgressConfig}
          />
        );
      case "time-logger":
        return (
          <TimeLoggerTracker
            resolutionId={id}
            config={resolution.config as TimeLoggerConfig}
          />
        );
      default:
        return <p className="text-slate text-center">Unknown tracker type</p>;
    }
  };

  return (
    <main className="min-h-screen pb-8 safe-bottom bg-linear-to-b from-ivory via-white to-ivory">
      {/* Animations */}
      <style jsx>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-slideUp { animation: slideUp 0.4s ease-out forwards; }
        .animate-fadeIn { animation: fadeIn 0.3s ease-out forwards; }
      `}</style>

      {/* Header */}
      <header className={`sticky top-0 z-40 bg-ivory/90 backdrop-blur-lg border-b border-pine/10 transition-all duration-300 ${mounted ? "animate-fadeIn" : "opacity-0"}`}>
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="p-2 -ml-2 rounded-xl hover:bg-pine/10 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-charcoal" />
            </button>
            <div>
              <h1 className="text-lg font-bold text-charcoal">{resolution.title}</h1>
              <p className="text-xs text-slate">{resolution.description}</p>
            </div>
          </div>
          <Link
            href={`/resolution/${id}/notifications`}
            className="p-2 rounded-xl hover:bg-pine/10 transition-colors"
          >
            <Bell className="w-5 h-5 text-slate" />
          </Link>
        </div>
      </header>

      {/* Content */}
      <div className={`px-4 py-4 transition-all duration-500 ${mounted ? "animate-slideUp" : "opacity-0"}`}>
        {resolutionStatus?.status === "completed" && (
          <div className="mb-6 bg-linear-to-r from-gold/20 to-gold/10 rounded-2xl p-4 border border-gold/30 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-gold" />
                <div>
                  <p className="font-bold text-charcoal text-lg">Completed! 🎉</p>
                  <p className="text-sm text-slate">You achieved this resolution</p>
                </div>
              </div>
              <button
                onClick={handleResetStatus}
                className="text-xs text-slate hover:text-charcoal underline"
              >
                Reset
              </button>
            </div>
          </div>
        )}

        {resolutionStatus?.status === "failed" && (
          <div className="mb-6 bg-linear-to-r from-cranberry/20 to-cranberry/10 rounded-2xl p-4 border border-cranberry/30 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <XCircle className="w-8 h-8 text-cranberry" />
                <div>
                  <p className="font-bold text-charcoal text-lg">Failed</p>
                  <p className="text-sm text-slate">Better luck next time</p>
                </div>
              </div>
              <button
                onClick={handleResetStatus}
                className="text-xs text-slate hover:text-charcoal underline"
              >
                Reset
              </button>
            </div>
          </div>
        )}

        {renderTracker()}

        {/* Complete/Fail Buttons */}
        {!resolutionStatus?.status && (
          <div className="mt-8 space-y-3">
            <div className="flex gap-3">
              <Button
                onClick={() => setShowCompleteModal(true)}
                className="flex-1 bg-pine hover:bg-pine/90"
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Mark Complete
              </Button>
              <Button
                onClick={() => setShowFailModal(true)}
                variant="secondary"
                className="flex-1 border-cranberry text-cranberry hover:bg-cranberry/10"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Mark Failed
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Complete Confirmation Modal */}
      <Modal isOpen={showCompleteModal} onClose={() => setShowCompleteModal(false)} title="Mark as Complete?">
        <div className="space-y-4">
          <p className="text-charcoal">
            Are you sure you want to mark <strong>{resolution.title}</strong> as completed?
          </p>
          <p className="text-sm text-slate">
            This will show as &quot;Completed&quot; on your dashboard.
          </p>
          <div className="flex gap-3">
            <Button
              onClick={() => setShowCompleteModal(false)}
              variant="secondary"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleMarkComplete}
              className="flex-1 bg-pine hover:bg-pine/90"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Confirm
            </Button>
          </div>
        </div>
      </Modal>

      {/* Fail Confirmation Modal */}
      <Modal isOpen={showFailModal} onClose={() => setShowFailModal(false)} title="Mark as Failed?">
        <div className="space-y-4">
          <p className="text-charcoal">
            Are you sure you want to mark <strong>{resolution.title}</strong> as failed?
          </p>
          <p className="text-sm text-slate">
            This will show as &quot;Failed&quot; on your dashboard.
          </p>
          <div className="flex gap-3">
            <Button
              onClick={() => setShowFailModal(false)}
              variant="secondary"
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleMarkFailed}
              className="flex-1 bg-cranberry hover:bg-cranberry/90 text-white"
            >
              <XCircle className="w-4 h-4 mr-2" />
              Confirm
            </Button>
          </div>
        </div>
      </Modal>
    </main>
  );
}
