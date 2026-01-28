import { RESOLUTIONS } from "@/lib/resolutions";
import NotificationsPageClient from "./NotificationsPageClient";

// Required for static export - generate pages for all known resolution IDs
export function generateStaticParams() {
  return RESOLUTIONS.map((r) => ({ id: r.id }));
}

export default function NotificationsPage() {
  return <NotificationsPageClient />;
}
