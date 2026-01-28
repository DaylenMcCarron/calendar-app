"use client";

import { useRouter } from "next/navigation";
import { db } from "@/lib/db";
import { Button, Modal } from "@/components/ui";
import { useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  Download,
  Upload,
  Trash2,
  AlertTriangle,
  Check,
  Smartphone,
} from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle PWA install prompt
  if (typeof window !== "undefined") {
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    });
  }

  const handleExport = async () => {
    try {
      const data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        entries: await db.entries.toArray(),
        investments: await db.investments.toArray(),
        subtasks: await db.subtasks.toArray(),
        checklistItems: await db.checklistItems.toArray(),
        activityItems: await db.activityItems.toArray(),
        recurringTasks: await db.recurringTasks.toArray(),
        recurringTaskCompletions: await db.recurringTaskCompletions.toArray(),
        manualProgress: await db.manualProgress.toArray(),
        notifications: await db.notifications.toArray(),
        settings: await db.settings.toArray(),
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ny2026-backup-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setSuccessMessage("Data exported successfully!");
      setShowSuccessModal(true);
    } catch (error) {
      console.error("Export failed:", error);
      alert("Export failed. Please try again.");
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      // Validate structure
      if (!data.version || !data.exportedAt) {
        throw new Error("Invalid backup file");
      }

      // Clear existing data
      await db.entries.clear();
      await db.investments.clear();
      await db.subtasks.clear();
      await db.checklistItems.clear();
      await db.activityItems.clear();
      await db.recurringTasks.clear();
      await db.recurringTaskCompletions.clear();
      await db.manualProgress.clear();
      await db.notifications.clear();
      await db.settings.clear();

      // Import new data (without IDs to let Dexie auto-generate)
      if (data.entries?.length) {
        await db.entries.bulkAdd(
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          data.entries.map(({ id, ...rest }: Record<string, unknown>) => rest)
        );
      }
      if (data.investments?.length) {
        await db.investments.bulkAdd(
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          data.investments.map(({ id, ...rest }: Record<string, unknown>) => rest)
        );
      }
      if (data.subtasks?.length) {
        await db.subtasks.bulkAdd(
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          data.subtasks.map(({ id, ...rest }: Record<string, unknown>) => rest)
        );
      }
      if (data.checklistItems?.length) {
        await db.checklistItems.bulkAdd(
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          data.checklistItems.map(({ id, ...rest }: Record<string, unknown>) => rest)
        );
      }
      if (data.activityItems?.length) {
        await db.activityItems.bulkAdd(
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          data.activityItems.map(({ id, ...rest }: Record<string, unknown>) => rest)
        );
      }
      if (data.recurringTasks?.length) {
        await db.recurringTasks.bulkAdd(
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          data.recurringTasks.map(({ id, ...rest }: Record<string, unknown>) => rest)
        );
      }
      if (data.recurringTaskCompletions?.length) {
        await db.recurringTaskCompletions.bulkAdd(
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          data.recurringTaskCompletions.map(({ id, ...rest }: Record<string, unknown>) => rest)
        );
      }
      if (data.manualProgress?.length) {
        await db.manualProgress.bulkAdd(
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          data.manualProgress.map(({ id, ...rest }: Record<string, unknown>) => rest)
        );
      }
      if (data.notifications?.length) {
        await db.notifications.bulkAdd(
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          data.notifications.map(({ id, ...rest }: Record<string, unknown>) => rest)
        );
      }
      if (data.settings?.length) {
        await db.settings.bulkAdd(data.settings);
      }

      setSuccessMessage("Data imported successfully!");
      setShowSuccessModal(true);
    } catch (error) {
      console.error("Import failed:", error);
      alert("Import failed. Please check the file and try again.");
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleReset = async () => {
    try {
      await db.entries.clear();
      await db.investments.clear();
      await db.subtasks.clear();
      await db.checklistItems.clear();
      await db.activityItems.clear();
      await db.recurringTasks.clear();
      await db.recurringTaskCompletions.clear();
      await db.manualProgress.clear();
      await db.notifications.clear();
      await db.settings.clear();

      setShowResetModal(false);
      setSuccessMessage("All data has been reset!");
      setShowSuccessModal(true);
    } catch (error) {
      console.error("Reset failed:", error);
      alert("Reset failed. Please try again.");
    }
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    // @ts-expect-error - beforeinstallprompt is not in TypeScript types
    await installPrompt.prompt();
    setInstallPrompt(null);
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
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-slideUp { animation: slideUp 0.4s ease-out forwards; }
        .animate-fadeIn { animation: fadeIn 0.3s ease-out forwards; }
        .animate-scaleIn { animation: scaleIn 0.3s ease-out forwards; }
      `}</style>

      {/* Header */}
      <header className={`sticky top-0 z-40 bg-ivory/90 backdrop-blur-lg border-b border-pine/10 transition-all duration-300 ${mounted ? "animate-fadeIn" : "opacity-0"}`}>
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => router.back()}
            className="p-2 -ml-2 rounded-xl hover:bg-pine/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-charcoal" />
          </button>
          <h1 className="text-lg font-bold text-charcoal">Settings</h1>
        </div>
      </header>

      <div className="px-4 py-4 space-y-6">
        {/* Install PWA */}
        {installPrompt && (
          <div className={`bg-linear-to-r from-pine/10 to-sage/10 rounded-2xl p-4 border border-pine/20 transition-all duration-500 ${mounted ? "animate-scaleIn" : "opacity-0"}`}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-pine/20 flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-pine" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-charcoal">Install App</p>
                <p className="text-sm text-slate mt-1">
                  Install NY 2026 on your device for the best offline experience.
                </p>
                <Button size="sm" onClick={handleInstall} className="mt-3">
                  Install Now
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Data Management */}
        <div className={`bg-white rounded-2xl shadow-lg overflow-hidden border border-slate/10 transition-all duration-500 ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.1s" }}>
          <h2 className="font-semibold text-charcoal p-4 border-b border-ivory bg-linear-to-r from-ivory to-white">
            Data Management
          </h2>

          <div className="divide-y divide-ivory">
            {/* Export */}
            <button
              onClick={handleExport}
              className="w-full p-4 flex items-center gap-3 hover:bg-pine/5 transition-all duration-200 text-left group"
            >
              <div className="w-10 h-10 rounded-full bg-pine/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Download className="w-5 h-5 text-pine" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-charcoal">Export Data</p>
                <p className="text-sm text-slate">Download all your data as JSON</p>
              </div>
            </button>

            {/* Import */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-4 flex items-center gap-3 hover:bg-sage/5 transition-all duration-200 text-left group"
            >
              <div className="w-10 h-10 rounded-full bg-sage/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Upload className="w-5 h-5 text-sage" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-charcoal">Import Data</p>
                <p className="text-sm text-slate">Restore from a backup file</p>
              </div>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />

            {/* Reset */}
            <button
              onClick={() => setShowResetModal(true)}
              className="w-full p-4 flex items-center gap-3 hover:bg-cranberry/5 transition-all duration-200 text-left group"
            >
              <div className="w-10 h-10 rounded-full bg-cranberry/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Trash2 className="w-5 h-5 text-cranberry" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-cranberry">Reset All Data</p>
                <p className="text-sm text-slate">Delete everything and start fresh</p>
              </div>
            </button>
          </div>
        </div>

        {/* About */}
        <div className={`bg-white rounded-2xl p-4 shadow-lg border border-slate/10 transition-all duration-500 ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.2s" }}>
          <h2 className="font-semibold text-charcoal mb-3">About</h2>
          <div className="space-y-2 text-sm text-slate">
            <p>
              <strong className="text-charcoal">NY 2026</strong> - New Year Resolution Tracker
            </p>
            <p>Version 1.0.0</p>
            <p className="pt-2">
              Your data is stored locally on your device. Use Export/Import to
              back up your progress.
            </p>
          </div>
        </div>

        {/* Tips */}
        <div className={`bg-linear-to-r from-gold/10 to-gold/5 rounded-2xl p-4 border border-gold/20 transition-all duration-500 ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.3s" }}>
          <h3 className="font-medium text-charcoal mb-2 flex items-center gap-2">
            <span className="text-lg">💡</span> Tips
          </h3>
          <ul className="text-sm text-slate space-y-1">
            <li>• Export your data regularly as a backup</li>
            <li>• Install the app for offline access</li>
            <li>• Set reminders to stay on track</li>
          </ul>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      <Modal isOpen={showResetModal} onClose={() => setShowResetModal(false)} title="Reset All Data">
        <div className="text-center">
          <div className="w-16 h-16 bg-cranberry/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-cranberry" />
          </div>
          <p className="text-charcoal mb-2 font-medium">This cannot be undone!</p>
          <p className="text-sm text-slate mb-6">
            All your resolution data, progress, and settings will be permanently
            deleted.
          </p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => setShowResetModal(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleReset} className="flex-1">
              Yes, Reset
            </Button>
          </div>
        </div>
      </Modal>

      {/* Success Modal */}
      <Modal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)}>
        <div className="text-center py-4">
          <div className="w-16 h-16 bg-pine/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-pine" />
          </div>
          <p className="text-charcoal font-medium">{successMessage}</p>
          <Button onClick={() => setShowSuccessModal(false)} className="mt-4">
            Done
          </Button>
        </div>
      </Modal>
    </main>
  );
}
