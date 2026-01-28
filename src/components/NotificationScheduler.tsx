"use client";

import { useEffect, useCallback, useMemo } from "react";
import { db } from "@/lib/db";
import { useLiveQuery } from "dexie-react-hooks";

export function NotificationScheduler() {
  const notificationsData = useLiveQuery(() => db.notifications.toArray());
  const notifications = useMemo(() => notificationsData || [], [notificationsData]);

  const checkAndNotify = useCallback(async () => {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return;
    }

    const now = new Date();
    const currentDay = now.getDay();
    const currentTime = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;

    for (const notif of notifications) {
      if (!notif.enabled) continue;
      if (!notif.days.includes(currentDay)) continue;
      if (notif.time !== currentTime) continue;

      // Check if we already notified this minute (using localStorage)
      const key = `notified-${notif.id}-${now.toISOString().slice(0, 16)}`;
      if (localStorage.getItem(key)) continue;

      // Show notification
      new Notification("NY 2026 Reminder", {
        body: notif.title,
        icon: "/icon-192.png",
        badge: "/icon-192.png",
        tag: `ny2026-${notif.id}`,
      });

      // Mark as notified
      localStorage.setItem(key, "true");

      // Clean up old keys (keep only last 100)
      const allKeys = Object.keys(localStorage).filter((k) =>
        k.startsWith("notified-")
      );
      if (allKeys.length > 100) {
        allKeys.slice(0, allKeys.length - 100).forEach((k) => {
          localStorage.removeItem(k);
        });
      }
    }
  }, [notifications]);

  useEffect(() => {
    // Check every minute
    const interval = setInterval(checkAndNotify, 60000);

    // Also check immediately
    checkAndNotify();

    return () => clearInterval(interval);
  }, [checkAndNotify]);

  return null;
}
