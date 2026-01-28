"use client";

import { useParams, useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { getResolution } from "@/lib/resolutions";
import { Button, Input, Modal } from "@/components/ui";
import { useState, useSyncExternalStore } from "react";
import { ArrowLeft, Plus, Bell, BellOff, Trash2, Clock } from "lucide-react";

const emptySubscribe = () => () => {};
const getNotificationSupported = () => typeof window !== "undefined" && "Notification" in window;
const getNotificationPermission = () => getNotificationSupported() ? Notification.permission : "default";

export default function NotificationsPageClient() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [showModal, setShowModal] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const notificationSupported = useSyncExternalStore(emptySubscribe, getNotificationSupported, () => false);
  const initialPermission = useSyncExternalStore(emptySubscribe, getNotificationPermission, () => "default" as NotificationPermission);
  
  // Update permission state when initialPermission changes (on mount)
  if (mounted && permission === "default" && initialPermission !== "default") {
    setPermission(initialPermission);
  }
  
  const [form, setForm] = useState({
    title: "",
    time: "09:00",
    days: [1, 2, 3, 4, 5] as number[], // Mon-Fri by default
  });

  const resolution = getResolution(id);

  const notifications = useLiveQuery(
    () => db.notifications.where("resolutionId").equals(id).toArray()
  ) || [];

  const requestPermission = async () => {
    if (!notificationSupported) return;
    const result = await Notification.requestPermission();
    setPermission(result);
  };

  const handleAdd = async () => {
    if (!form.title || form.days.length === 0) return;

    await db.notifications.add({
      resolutionId: id,
      title: form.title,
      time: form.time,
      enabled: true,
      days: form.days,
    });

    setForm({ title: "", time: "09:00", days: [1, 2, 3, 4, 5] });
    setShowModal(false);
  };

  const toggleEnabled = async (notifId: number, enabled: boolean) => {
    await db.notifications.update(notifId, { enabled: !enabled });
  };

  const deleteNotification = async (notifId: number) => {
    await db.notifications.delete(notifId);
  };

  const toggleDay = (day: number) => {
    if (form.days.includes(day)) {
      setForm({ ...form, days: form.days.filter((d) => d !== day) });
    } else {
      setForm({ ...form, days: [...form.days, day].sort() });
    }
  };

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  if (!resolution) {
    return null;
  }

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
          <div>
            <h1 className="text-lg font-bold text-charcoal">Reminders</h1>
            <p className="text-xs text-slate">{resolution.title}</p>
          </div>
        </div>
      </header>

      <div className="px-4 py-4 space-y-4">
        {/* Permission Status */}
        {notificationSupported && permission !== "granted" && (
          <div className={`bg-linear-to-r from-gold/10 to-gold/5 rounded-2xl p-4 border border-gold/20 transition-all duration-500 ${mounted ? "animate-scaleIn" : "opacity-0"}`}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center">
                <Bell className="w-5 h-5 text-gold" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-charcoal">Enable Notifications</p>
                <p className="text-sm text-slate mt-1">
                  Allow notifications to receive reminders for this resolution.
                </p>
                <Button size="sm" onClick={requestPermission} className="mt-3">
                  Enable Notifications
                </Button>
              </div>
            </div>
          </div>
        )}

        {!notificationSupported && (
          <div className={`bg-cranberry/10 rounded-2xl p-4 border border-cranberry/20 transition-all duration-500 ${mounted ? "animate-scaleIn" : "opacity-0"}`}>
            <p className="text-sm text-cranberry">
              Notifications are not supported in this browser.
            </p>
          </div>
        )}

        {/* Add Button */}
        <div className={`transition-all duration-500 ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.1s" }}>
          <Button onClick={() => setShowModal(true)} className="w-full">
            <Plus className="w-4 h-4 mr-2" />
            Add Reminder
          </Button>
        </div>

        {/* Notifications List */}
        {notifications.length === 0 ? (
          <div className={`bg-white rounded-2xl p-8 shadow-lg text-center border border-slate/10 transition-all duration-500 ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.2s" }}>
            <div className="w-16 h-16 rounded-full bg-slate/10 flex items-center justify-center mx-auto mb-3">
              <Bell className="w-8 h-8 text-slate-light" />
            </div>
            <p className="text-slate font-medium">No reminders set</p>
            <p className="text-sm text-slate-light mt-1">
              Add reminders to stay on track
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notif, idx) => (
              <div
                key={notif.id}
                className={`bg-white rounded-2xl p-4 shadow-lg border border-slate/10 hover:shadow-xl transition-all duration-300 ${
                  !notif.enabled ? "opacity-60" : ""
                } ${mounted ? "animate-slideUp" : "opacity-0"}`}
                style={{ animationDelay: `${0.2 + idx * 0.1}s` }}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-charcoal">{notif.title}</p>
                    <div className="flex items-center gap-2 mt-1 text-sm text-slate">
                      <Clock className="w-3 h-3" />
                      <span>{notif.time}</span>
                    </div>
                    <div className="flex gap-1 mt-2">
                      {dayNames.map((day, idx) => (
                        <span
                          key={idx}
                          className={`w-6 h-6 rounded-full text-xs flex items-center justify-center ${
                            notif.days.includes(idx)
                              ? "bg-pine text-white"
                              : "bg-ivory text-slate"
                          }`}
                        >
                          {day[0]}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => notif.id && toggleEnabled(notif.id, notif.enabled)}
                      className={`p-2 rounded-lg transition-colors ${
                        notif.enabled
                          ? "bg-pine/10 text-pine"
                          : "bg-ivory text-slate"
                      }`}
                    >
                      {notif.enabled ? (
                        <Bell className="w-4 h-4" />
                      ) : (
                        <BellOff className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => notif.id && deleteNotification(notif.id)}
                      className="p-2 rounded-lg hover:bg-cranberry/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4 text-cranberry" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Info */}
        <div className={`bg-linear-to-r from-ivory to-white rounded-2xl p-4 text-sm text-slate border border-slate/10 transition-all duration-500 ${mounted ? "animate-slideUp" : "opacity-0"}`} style={{ animationDelay: "0.4s" }}>
          <p>
            <strong className="text-charcoal">Note:</strong> Reminders work best when the app is open. For
            reliable notifications, keep the app installed as a PWA.
          </p>
        </div>
      </div>

      {/* Add Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Reminder">
        <div className="space-y-4">
          <Input
            label="Reminder Message"
            placeholder="e.g., Time to practice guitar!"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />

          <Input
            label="Time"
            type="time"
            value={form.time}
            onChange={(e) => setForm({ ...form, time: e.target.value })}
          />

          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              Repeat on
            </label>
            <div className="flex gap-2">
              {dayNames.map((day, idx) => (
                <button
                  key={idx}
                  onClick={() => toggleDay(idx)}
                  className={`w-10 h-10 rounded-full text-sm font-medium transition-colors ${
                    form.days.includes(idx)
                      ? "bg-pine text-white"
                      : "bg-ivory text-charcoal hover:bg-sage/20"
                  }`}
                >
                  {day[0]}
                </button>
              ))}
            </div>
          </div>

          <Button onClick={handleAdd} className="w-full">
            Save Reminder
          </Button>
        </div>
      </Modal>
    </main>
  );
}
