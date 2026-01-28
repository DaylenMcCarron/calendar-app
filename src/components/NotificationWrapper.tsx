"use client";

import dynamic from "next/dynamic";

const NotificationScheduler = dynamic(
  () => import("./NotificationScheduler").then((mod) => mod.NotificationScheduler),
  { ssr: false }
);

export function NotificationWrapper() {
  return <NotificationScheduler />;
}
